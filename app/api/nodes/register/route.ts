import { isAddress, isHex as isEvmHex, verifyMessage } from "viem";
import { isNodeAvatar, nodeIdentity, nodeNameProblem, normalizeNodeName } from "@/app/lib/node-identity";
import { clientIp, lookupGeo } from "@/app/lib/geo";
import { getSettings } from "@/app/lib/settings-server";
import { SUPPORTED_SENSORS, type SensorName } from "@/app/lib/ingest";
import { networkDb, type ActivityDoc, type ChallengeDoc, type NodeDoc, type WalletDoc } from "@/app/lib/network-db";
import {
  CHALLENGE_PREFIX,
  isHex,
  nodeIdFromPublicKey,
  ownershipMessage,
  verifyDeviceSignature,
} from "@/app/lib/node-crypto";

type RegisterBody = {
  nodeId: string;
  publicKey: string;
  board: "esp32" | "esp32-s3";
  chip: string;
  firmware: string;
  sensors: { sensor: SensorName; pin: number }[];
  challenge: string;
  deviceSignature: string;
  owner: `0x${string}`;
  ownerSignature: `0x${string}`;
  /** Optional: a chosen name and avatar. A taken name doesn't block joining; the node keeps its automatic name. */
  name?: string;
  avatar?: string;
  /** What the node is for; defaults to environment monitoring. */
  purpose?: "environment" | "samples" | "both";
  /**
   * Set by the open node simulator. A simulated node is badged everywhere and never earns,
   * so it may state its own place instead of the caller's IP location.
   */
  simulated?: boolean;
  location?: { city: string; country: string; countryCode: string; lat: number; lon: number };
};

function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function parse(value: unknown): RegisterBody | string {
  if (!value || typeof value !== "object") return "Body must be a JSON object.";
  const data = value as Record<string, unknown>;
  if (!isHex(data.nodeId, 16)) return "nodeId is invalid.";
  if (!isHex(data.publicKey, 130)) return "publicKey is invalid.";
  if (data.board !== "esp32" && data.board !== "esp32-s3") return "board is invalid.";
  if (typeof data.chip !== "string" || data.chip.length > 40) return "chip is invalid.";
  if (typeof data.firmware !== "string" || data.firmware.length > 32) return "firmware is invalid.";
  if (!isHex(data.challenge, 64)) return "challenge is invalid.";
  if (!isHex(data.deviceSignature) || data.deviceSignature.length > 144) return "deviceSignature is invalid.";
  if (typeof data.owner !== "string" || !isAddress(data.owner)) return "owner must be a wallet address.";
  if (typeof data.ownerSignature !== "string" || !isEvmHex(data.ownerSignature)) return "ownerSignature is invalid.";
  if (!Array.isArray(data.sensors) || data.sensors.length < 1 || data.sensors.length > 2) {
    return "Choose one or two sensors.";
  }
  for (const item of data.sensors as Record<string, unknown>[]) {
    if (!SUPPORTED_SENSORS.includes(item.sensor as SensorName)) return "Unsupported sensor.";
    if (typeof item.pin !== "number" || !Number.isInteger(item.pin) || item.pin < 0 || item.pin > 48) {
      return "Sensor pin is invalid.";
    }
  }
  const sensors = data.sensors as { sensor: string; pin: number }[];
  if (new Set(sensors.map((item) => item.pin)).size !== sensors.length) return "Each sensor needs its own pin.";
  if (new Set(sensors.map((item) => item.sensor)).size !== sensors.length) return "Choose each sensor type once.";
  if (data.name !== undefined) {
    if (typeof data.name !== "string") return "name is invalid.";
    data.name = normalizeNodeName(data.name);
    const problem = nodeNameProblem(data.name as string);
    if (problem) return `Name: ${problem}`;
  }
  if (data.avatar !== undefined && !isNodeAvatar(data.avatar)) return "avatar is invalid.";
  if (data.purpose !== undefined && data.purpose !== "environment" && data.purpose !== "samples" && data.purpose !== "both") return "purpose is invalid.";
  if (data.simulated !== undefined && typeof data.simulated !== "boolean") return "simulated is invalid.";
  if (data.location !== undefined) {
    const place = data.location as Record<string, unknown>;
    if (data.simulated !== true) return "Only simulated nodes may state a location.";
    if (typeof place !== "object" || !place || typeof place.city !== "string" || typeof place.country !== "string" || typeof place.countryCode !== "string" || !/^[A-Z]{2}$/.test(place.countryCode) || typeof place.lat !== "number" || typeof place.lon !== "number" || Math.abs(place.lat) > 90 || Math.abs(place.lon) > 180) {
      return "location is invalid.";
    }
  }
  return data as unknown as RegisterBody;
}

/**
 * Registers a node after three checks:
 *  1. the node ID matches its public key,
 *  2. the device signed this one-time challenge (the physical board is present),
 *  3. the wallet signed the ownership message for this node and challenge.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return fail("Body must be valid JSON.");
  }
  const body = parse(json);
  if (typeof body === "string") return fail(body);
  const settings = await getSettings();
  if (!settings.joinOpen) return fail("Joining is paused by the network operators. Please try again later.", 403);

  if (nodeIdFromPublicKey(body.publicKey) !== body.nodeId) return fail("Node ID does not match the device key.");
  if (!verifyDeviceSignature(body.publicKey, CHALLENGE_PREFIX + body.challenge, body.deviceSignature)) {
    return fail("Hardware verification failed: the device signature is not valid.", 401);
  }
  const walletOk = await verifyMessage({
    address: body.owner,
    message: ownershipMessage(body.nodeId, body.challenge),
    signature: body.ownerSignature,
  }).catch(() => false);
  if (!walletOk) return fail("Wallet signature does not match the owner address.", 401);

  try {
    const db = await networkDb();
    const now = new Date();
    // Consume the challenge atomically so it can't be replayed.
    const used = await db.collection<ChallengeDoc>("challenges").findOneAndUpdate(
      { _id: body.challenge, usedAt: null, expiresAt: { $gt: now } },
      { $set: { usedAt: now } },
    );
    if (!used) return fail("This verification challenge expired or was already used. Start verification again.", 409);

    const nodes = db.collection<NodeDoc>("nodes");
    const owner = body.owner.toLowerCase();
    const existing = await nodes.findOne({ _id: body.nodeId });
    if (existing?.status === "revoked") return fail("This node was revoked by the network operators.", 403);
    const walletDoc = await db.collection<WalletDoc>("wallets").findOne({ _id: owner }, { projection: { banned: 1 } });
    if (walletDoc?.banned) return fail("This wallet can't claim nodes.", 403);
    if (existing && existing.owner !== owner) {
      return fail("This node is already registered to another wallet.", 409);
    }

    const geo = body.simulated && body.location
      ? { city: body.location.city.slice(0, 60), country: body.location.country.slice(0, 60), countryCode: body.location.countryCode, lat: Math.round(body.location.lat * 100) / 100, lon: Math.round(body.location.lon * 100) / 100 }
      : await lookupGeo(clientIp(request));
    if (existing && Boolean(existing.simulated) !== Boolean(body.simulated)) return fail("A node can't switch between real and simulated.", 409);
    await nodes.updateOne(
      { _id: body.nodeId },
      {
        $set: {
          publicKey: body.publicKey,
          owner,
          board: body.board,
          chip: body.chip,
          firmware: body.firmware,
          sensors: body.sensors,
          ...(body.avatar ? { avatar: body.avatar } : {}),
          ...(body.purpose ? { purpose: body.purpose } : {}),
          ...(body.simulated ? { simulated: true } : {}),
          // Kept so the registration can be relayed to the on-chain NodeRegistry, which re-checks both signatures.
          claim: { challenge: body.challenge, deviceSignature: body.deviceSignature, ownerSignature: body.ownerSignature, owner, at: now },
          country: geo?.country ?? null,
          countryCode: geo?.countryCode ?? null,
          city: geo?.city || null,
          lat: geo?.lat ?? null,
          lon: geo?.lon ?? null,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now, lastSeenAt: null, transferNonce: 0, ownerHistory: [{ owner, since: now, via: "join" }] },
      },
      { upsert: true },
    );
    let nameStatus: "set" | "taken" | "unchanged" = "unchanged";
    if (body.name && body.name !== existing?.name) {
      try {
        await nodes.updateOne({ _id: body.nodeId }, { $set: { name: body.name, nameLower: body.name } });
        nameStatus = "set";
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        nameStatus = "taken";
      }
    }
    const identity = nodeIdentity({ id: body.nodeId, name: nameStatus === "set" ? body.name : existing?.name, avatar: body.avatar ?? existing?.avatar });
    if (body.simulated) {
      await db.collection<WalletDoc>("wallets").updateOne(
        { _id: owner },
        { $set: { simulated: true, updatedAt: now }, $setOnInsert: { rewardUnits: 0, validUploads: 0, firstSeenAt: now } },
        { upsert: true },
      );
    }
    if (!existing) {
      await db.collection<ActivityDoc>("activity").insertOne({
        ts: now,
        kind: "joined",
        nodeId: body.nodeId,
        text: `joined from ${[geo?.city, geo?.country].filter(Boolean).join(", ") || "an unknown location"} with ${body.sensors.map((item) => item.sensor).join(" + ")}`,
        ref: owner,
      });
    }
    return Response.json(
      { nodeId: body.nodeId, owner, country: geo?.country ?? null, city: geo?.city || null, rejoined: Boolean(existing), ...identity, nameStatus },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Node registration failed.", error);
    return fail("The network database is unavailable.", 503);
  }
}
