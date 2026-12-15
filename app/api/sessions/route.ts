import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { connection } from "next/server";
import { isAddress, isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, ONLINE_WINDOW_MS, type NodeDoc, type SessionDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { activeProtocol, MAX_SESSIONS_PER_DAY, PICKUP_MS, publicSession, settleSessions } from "@/app/lib/session-server";
import { canRecordSamples, CUSTOM_PREFIX, customLabel, labelsFor, MIN_SESSION_FIRMWARE, recentRestarts, sessionMessage, type SensorName, type SessionKind } from "@/app/lib/sessions";
import { compareFirmware } from "@/app/lib/settings";

const MAX_SKEW_MS = 10 * 60 * 1000;

function reply(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Sessions, newest first: ?node=<id> or ?owner=<address> or ?label=<id>, ?limit (max 100). Summaries only. */
export async function GET(request: Request) {
  await connection();
  const params = new URL(request.url).searchParams;
  const node = params.get("node");
  const owner = params.get("owner");
  const label = params.get("label");
  const limit = Math.min(100, Math.max(1, Number(params.get("limit")) || 30));
  if (node && !isHex(node, 16)) return reply(400, { error: "Invalid node ID." });
  if (owner && !isAddress(owner)) return reply(400, { error: "Invalid wallet address." });
  try {
    const db = await networkDb();
    await settleSessions(db, node ? { nodeId: node } : {});
    const filter: Record<string, unknown> = {};
    if (node) filter.nodeId = node;
    if (owner) filter.owner = owner.toLowerCase();
    if (label) filter.label = label;
    if (!node && !owner) filter.status = { $in: ["unverified", "calibrated", "rejected"] };
    const sessions = await db.collection<SessionDoc>("sessions").find(filter, { sort: { createdAt: -1 }, limit, projection: { channels: 0 } }).toArray();
    return reply(200, { sessions: sessions.map((session) => publicSession(session)) });
  } catch (error) {
    console.error("Could not list sessions.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}

/**
 * The owner starts a guided session for one of their nodes. The node picks it up with its
 * next regular upload (the ingest reply carries it), so no USB is needed.
 */
export async function POST(request: Request) {
  let body: { nodeId?: unknown; kind?: unknown; label?: unknown; variant?: unknown; notes?: unknown; issuedAt?: unknown; signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return reply(400, { error: "Body must be valid JSON." });
  }
  if (!isHex(body.nodeId, 16)) return reply(400, { error: "Invalid node ID." });
  const kind = body.kind as SessionKind;
  if (kind !== "sample" && kind !== "blank" && kind !== "reference") return reply(400, { error: "Choose sample, blank, or reference." });
  const label = kind === "blank" ? "blank" : kind === "reference" ? "reference-ethanol" : typeof body.label === "string" ? body.label : "";
  const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);
  if (typeof body.issuedAt !== "string" || Number.isNaN(Date.parse(body.issuedAt)) || Math.abs(Date.now() - Date.parse(body.issuedAt)) > MAX_SKEW_MS) {
    return reply(400, { error: "This request has expired. Try again." });
  }
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return reply(400, { error: "A wallet signature is required." });

  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: body.nodeId });
    if (!node || node.status === "revoked") return reply(404, { error: "Node not found." });
    const ok = await verifyMessage({ address: node.owner as `0x${string}`, message: sessionMessage(node._id, kind, label, body.issuedAt), signature: body.signature as `0x${string}` }).catch(() => false);
    if (!ok) return reply(401, { error: "Only the node's owner can start a session." });
    if (node.status === "suspended") return reply(409, { error: "This node is suspended." });
    if (!canRecordSamples(node.purpose)) return reply(409, { error: "This node is set to environment monitoring only. Change its purpose to Sample collection or Both first." });
    if (compareFirmware(node.firmware, MIN_SESSION_FIRMWARE) < 0) return reply(409, { error: `Sample sessions need firmware ${MIN_SESSION_FIRMWARE} or newer (this node runs ${node.firmware}). Update it from Add node → A node I already have.` });
    if (!node.lastSeenAt || Date.now() - node.lastSeenAt.getTime() > ONLINE_WINDOW_MS) return reply(409, { error: "The node is offline. It picks up sessions with its regular uploads." });
    const restarts = recentRestarts(node.boots ?? [], Date.now());
    if (restarts >= 2) {
      const reason = node.boots?.at(-1)?.reason;
      return reply(409, { error: `${node.name ?? "This node"} restarted ${restarts} times in the last 5 minutes${reason ? ` (last reason: ${reason})` : ""}. A session needs about 4 minutes of steady running, so fix the restarts first: see its Run history.` });
    }
    let labelName = kind === "blank" ? "Blank (clean water or empty jar)" : "Ethanol reference (vodka or 40% ethanol)";
    if (kind === "sample") {
      if (label.startsWith(CUSTOM_PREFIX)) {
        // A name the owner typed: allowed, but nothing is known about whether MQ sensors can sense it.
        const custom = customLabel(label.slice(CUSTOM_PREFIX.length));
        if (!custom || custom.id !== label) return reply(400, { error: "Use 2–40 letters, numbers, spaces, or . , ' & ( ) % / - for the sample name." });
        labelName = custom.name;
      } else {
        const offered = labelsFor(node.sensors.map((item) => item.sensor as SensorName)).find((item) => item.id === label);
        if (!offered) return reply(400, { error: "That sample isn't one this node's sensors can sense. Pick one from the list or type your own name." });
        labelName = offered.name;
      }
    }

    await settleSessions(db, { nodeId: node._id });
    const sessions = db.collection<SessionDoc>("sessions");
    if (await sessions.findOne({ nodeId: node._id, status: { $in: ["waiting", "running"] } })) return reply(409, { error: "This node already has a session in progress." });
    const today = await sessions.countDocuments({ nodeId: node._id, createdAt: { $gte: new Date(Date.now() - 24 * 3600 * 1000) } });
    if (today >= MAX_SESSIONS_PER_DAY) return reply(429, { error: `Up to ${MAX_SESSIONS_PER_DAY} sessions per node per day.` });

    const now = new Date();
    const doc: SessionDoc = {
      _id: new ObjectId(),
      nodeId: node._id,
      owner: node.owner,
      kind,
      label,
      labelName,
      variant: text(body.variant, 80),
      notes: text(body.notes, 280),
      code: randomBytes(16).toString("hex"),
      protocol: activeProtocol(),
      status: "waiting",
      createdAt: now,
      expiresAt: new Date(now.getTime() + PICKUP_MS),
      startedAt: null,
      startReceivedAt: null,
      finishedAt: null,
      bootId: null,
      firmware: null,
      uptimeAtStartMs: null,
      uptimeAtEndMs: null,
      channels: [],
      result: null,
      dataHash: null,
      city: node.city,
      country: node.country,
      countryCode: node.countryCode,
      failure: null,
    };
    await sessions.insertOne(doc);
    return reply(200, { session: publicSession(doc) });
  } catch (error) {
    console.error("Could not start session.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}
