import { airScore, eventFeatures, stepChannel, type ClosedEvent } from "@/app/lib/air";
import { maybeAnchor } from "@/app/lib/anchor";
import { isReplay, measuredTime, parseIngestBody } from "@/app/lib/ingest";
import {
  networkDb,
  type ActivityDoc,
  type EventDoc,
  type NodeDoc,
  type ReadingDoc,
  type RewardDayDoc,
  type SessionDoc,
  type UploadDoc,
  type WalletDoc,
} from "@/app/lib/network-db";
import { isHex, sha256Hex, verifyDeviceSignature } from "@/app/lib/node-crypto";
import { classifyReading, isValidUpload, type QualityFlag } from "@/app/lib/quality";
import { formatReward, rewardFor, utcDay } from "@/app/lib/rewards";
import { compareFirmware } from "@/app/lib/settings";
import { notifyLive } from "@/app/lib/live-server";
import { getSettings } from "@/app/lib/settings-server";
import { canRecordSamples } from "@/app/lib/sessions";
import { predictSmell } from "@/app/lib/smell-model";

// Overridable only so automated tests don't have to wait between uploads.
const MIN_UPLOAD_GAP_MS = Number(process.env.INGEST_MIN_GAP_MS ?? 4000);

// "Connection: close" makes the node's HTTP client close and clear its connection. With
// keep-alive, firmware before 0.4.1 freed the client too early and crashed after each upload.
function reply(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", Connection: "close" } });
}

/**
 * Receives signed readings from a registered node. The signature covers the exact
 * request bytes, so the body is verified before anything is trusted or stored. Then:
 * quality flags → air signal and smell events → reward → storage → activity → anchoring.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("x-roint-signature") ?? "";
  if (!isHex(signature) || signature.length > 144) return reply(401, { error: "Missing or malformed signature." });

  const raw = await request.text();
  const parsed = parseIngestBody(raw);
  if ("error" in parsed) return reply(400, { error: parsed.error });
  const { body } = parsed;

  try {
    const settings = await getSettings();
    if (!settings.ingestEnabled) return reply(503, { error: "The network is in maintenance; uploads are paused. Keep retrying." });
    const db = await networkDb();
    const nodes = db.collection<NodeDoc>("nodes");
    const node = await nodes.findOne({ _id: body.node_id });
    if (!node) return reply(404, { error: "Unknown node. Join the network first." });
    if (node.status === "revoked") return reply(403, { error: "This node was revoked by the network operators." });
    if (!verifyDeviceSignature(node.publicKey, raw, signature)) return reply(401, { error: "Signature does not match the node key." });
    if (isReplay(node, body.boot_id, body.seq)) return reply(409, { error: "Replayed or out-of-order upload." });

    const now = new Date();
    // When the readings were taken: the node's clock for buffered (offline) uploads, else now.
    const measured = measuredTime(body.measured_at, now);
    if ("error" in measured) return reply(422, { error: measured.error });
    const at = measured.at;
    const backfilled = now.getTime() - at.getTime() > 2 * 60 * 1000;
    // Rate limit on measurement time, across reboots too, so a backlog can be sent quickly
    // but a node can never report more often than real time allows.
    const lastAt = node.lastMeasuredAt ?? node.lastSeenAt;
    if (lastAt && at.getTime() - lastAt.getTime() < MIN_UPLOAD_GAP_MS) {
      // With its own measurement time an upload can never become valid by retrying (the time is
      // signed): reject permanently so the node drops it instead of blocking its offline queue.
      return body.measured_at !== undefined ? reply(409, { error: "Measured too soon after this node's previous upload." }) : reply(429, { error: "Uploads are too frequent." });
    }

    // Every signed upload is accepted at most once, even after the node reboots.
    const uploadHash = sha256Hex(raw);
    try {
      await db.collection<UploadDoc>("uploads").insertOne({
        _id: uploadHash,
        nodeId: node._id,
        ts: at,
        receivedAt: now,
        bootId: body.boot_id,
        uptimeMs: body.uptime_ms,
        ...(node.simulated ? { simulated: true } : {}),
        ...(node.bootId !== body.boot_id ? { resetReason: body.reset_reason ?? null } : {}),
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return reply(409, { error: "This upload was already received." });
      throw error;
    }

    // Quality and air signal, per channel.
    const channels = { ...(node.channels ?? {}) };
    const air: NonNullable<NodeDoc["air"]> = { ...(node.air ?? {}) };
    const flags: QualityFlag[] = [];
    const closedEvents: { sensor: (typeof body.readings)[number]["sensor"]; gpio: number; event: ClosedEvent }[] = [];
    const ratios = new Map<number, number>();
    for (const reading of body.readings) {
      const key = String(reading.gpio);
      const previous = channels[key] ?? {};
      const quality = classifyReading(reading.adc_raw, body.uptime_ms, previous, {
        warmupMs: settings.warmupSeconds * 1000,
        flatlineRun: settings.flatlineRun,
      });
      flags.push(quality.flag);
      let next = { ...previous, last: reading.adc_raw, run: quality.run };
      if (quality.flag === "ok") {
        // Only good readings move the baseline or open events.
        const step = stepChannel(previous, reading.adc_raw, at);
        next = { ...next, ...step.state };
        ratios.set(reading.gpio, step.ratio);
        air[reading.sensor] = { score: airScore(step.ratio), ratio: Math.round(step.ratio * 1000) / 1000 };
        if (step.closed) closedEvents.push({ sensor: reading.sensor, gpio: reading.gpio, event: step.closed });
      }
      channels[key] = next;
    }
    // Firmware older than the network minimum is stored but never counts.
    if (compareFirmware(body.firmware, settings.minFirmware) < 0) flags.fill("outdated");
    const valid = isValidUpload(flags);
    const wallet = await db.collection<WalletDoc>("wallets").findOne({ _id: node.owner }, { projection: { banned: 1 } });
    // Sample-only nodes are bench instruments: their continuous readings aren't environment data.
    // Simulated nodes earn in the off-chain ledger (so ranks and earnings are exercised), but their
    // wallets are never put in an on-chain reward root, so simulated tROINT can't be claimed.
    const earns = valid && settings.rewardsEnabled && node.status !== "suspended" && !wallet?.banned && node.purpose !== "samples";

    // Reward, capped per node per UTC day.
    const day = utcDay(at);
    const rewardDays = db.collection<RewardDayDoc>("reward_days");
    const today = await rewardDays.findOne({ _id: `${node._id}:${day}` });
    const reward = rewardFor(earns, today?.units ?? 0, { perUpload: settings.rewardPerUpload, dailyCap: settings.dailyCapPerNode });

    await db.collection<ReadingDoc>("readings").insertMany(
      body.readings.map((reading, index) => ({
        nodeId: node._id,
        ts: at,
        sensor: reading.sensor,
        gpio: reading.gpio,
        adcRaw: reading.adc_raw,
        adcPinMv: reading.adc_pin_mv,
        uploadHash,
        flag: flags[index]!,
      })),
    );
    await nodes.updateOne(
      { _id: node._id },
      {
        $set: { lastSeenAt: now, lastMeasuredAt: at, bootId: body.boot_id, lastSeq: body.seq, rssi: body.rssi, firmware: body.firmware, channels, air },
        $inc: { totalUploads: 1, validUploads: valid ? 1 : 0, rewardUnits: reward },
        // A new boot ID means the board restarted; keep the last 20 to diagnose restart loops.
        ...(node.bootId !== body.boot_id
          ? { $push: { boots: { $each: [{ at: now, reason: body.reset_reason ?? null }], $slice: -20 } } }
          : {}),
      },
    );
    if (valid) {
      await rewardDays.updateOne(
        { _id: `${node._id}:${day}` },
        { $setOnInsert: { nodeId: node._id, owner: node.owner, day }, $inc: { units: reward, validUploads: 1 } },
        { upsert: true },
      );
      await db.collection<WalletDoc>("wallets").updateOne(
        { _id: node.owner },
        { $setOnInsert: { firstSeenAt: now }, $set: { updatedAt: now }, $inc: { rewardUnits: reward, validUploads: 1 } },
        { upsert: true },
      );
    }

    // Smell events detected by this upload, with the community model's best guess.
    const activity: ActivityDoc[] = [
      {
        ts: now,
        kind: "upload",
        nodeId: node._id,
        text: valid
          ? `recorded ${body.readings.map((reading) => `${reading.sensor} ${reading.adc_raw}`).join(" · ")}${reward ? ` (+${formatReward(reward)} tROINT)` : ""}${backfilled ? ` · measured ${at.toISOString().slice(11, 16)} UTC, sent from its offline buffer` : ""}`
          : `sent readings flagged ${[...new Set(flags.filter((flag) => flag !== "ok"))].join(", ")}`,
        ref: uploadHash,
      },
    ];
    for (const item of closedEvents) {
      const other = [...ratios].find(([gpio]) => gpio !== item.gpio)?.[1] ?? null;
      const features = eventFeatures(item.event, other);
      const prediction = await predictSmell(db, features, settings.aiMinExamples);
      await db.collection<EventDoc>("events").insertOne({
        nodeId: node._id,
        owner: node.owner,
        sensor: item.sensor,
        gpio: item.gpio,
        startedAt: new Date(item.event.startedAt),
        endedAt: new Date(item.event.endedAt),
        durationS: item.event.durationS,
        peakRatio: Math.round(item.event.peakRatio * 1000) / 1000,
        meanRatio: Math.round((item.event.sumRatio / item.event.samples) * 1000) / 1000,
        features,
        prediction,
        label: null,
        city: node.city,
        country: node.country,
      });
      activity.push({
        ts: now,
        kind: "event",
        nodeId: node._id,
        text: `detected a smell event on ${item.sensor} (×${item.event.peakRatio.toFixed(2)} baseline)${prediction ? `, likely ${prediction.label}` : ""}`,
        ref: null,
      });
    }
    await db.collection<ActivityDoc>("activity").insertMany(activity);
    // Last, so the live stream only ever sees fully processed uploads.
    await db.collection<UploadDoc>("uploads").updateOne(
      { _id: uploadHash },
      {
        $set: {
          processedAt: new Date(),
          readings: body.readings.map((reading) => ({ sensor: reading.sensor, gpio: reading.gpio, adcRaw: reading.adc_raw })),
          flags,
          valid,
          reward,
          firmware: body.firmware,
          city: node.city,
          country: node.country,
          countryCode: node.countryCode,
        },
      },
    );
    notifyLive();

    // Commit batches to Peaq in the background; uploads never wait for the chain.
    void maybeAnchor(db).catch((error: unknown) => console.error("Anchoring failed.", error));

    // A waiting sample session rides on the reply, so the node needs no other channel. Only for
    // live uploads: a node flushing its offline backlog isn't ready to record.
    const waiting = !backfilled && canRecordSamples(node.purpose)
      ? await db.collection<SessionDoc>("sessions").findOne({ nodeId: node._id, status: "waiting", expiresAt: { $gt: now } }, { sort: { createdAt: 1 } })
      : null;
    const session = waiting
      ? { id: waiting._id!.toHexString(), code: waiting.code, baseline_s: waiting.protocol.baselineS, exposure_s: waiting.protocol.exposureS, recovery_s: waiting.protocol.recoveryS, interval_ms: waiting.protocol.intervalMs }
      : undefined;
    return reply(200, { ...(session ? { session } : {}), ok: true, valid, flags, reward: formatReward(reward), events: closedEvents.length });
  } catch (error) {
    console.error("Ingest failed.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}
