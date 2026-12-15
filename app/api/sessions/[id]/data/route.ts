import { ObjectId } from "mongodb";
import { networkDb, type ActivityDoc, type NodeDoc, type SessionDoc } from "@/app/lib/network-db";
import { isHex, sha256Hex, verifyDeviceSignature } from "@/app/lib/node-crypto";
import { protocolMs } from "@/app/lib/session-server";
import { evaluateSession, MAX_POINTS, type SensorName } from "@/app/lib/sessions";

const MAX_BYTES = 64 * 1024;

function intArray(value: unknown, min: number, max: number): number[] | null {
  if (!Array.isArray(value) || value.length > MAX_POINTS) return null;
  return value.every((item) => typeof item === "number" && Number.isInteger(item) && item >= min && item <= max) ? (value as number[]) : null;
}

/**
 * The node delivers the whole recording in one body signed by its key. Gates 1–3 run here;
 * a passing blank or ethanol reference becomes the node's calibration.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid session ID." }, { status: 400 });
  const signature = request.headers.get("x-roint-signature") ?? "";
  const raw = await request.text();
  if (!isHex(signature) || signature.length > 144) return Response.json({ error: "Missing or malformed signature." }, { status: 401 });
  if (raw.length === 0 || raw.length > MAX_BYTES) return Response.json({ error: "Body is empty or too large." }, { status: 413 });
  let body: { node_id?: unknown; session_id?: unknown; code?: unknown; boot_id?: unknown; firmware?: unknown; interval_ms?: unknown; uptime_start_ms?: unknown; uptime_end_ms?: unknown; channels?: unknown };
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  try {
    const db = await networkDb();
    const sessions = db.collection<SessionDoc>("sessions");
    const session = await sessions.findOne({ _id: new ObjectId(id) });
    if (!session || body.session_id !== id || body.node_id !== session.nodeId) return Response.json({ error: "Session not found." }, { status: 404 });
    const nodes = db.collection<NodeDoc>("nodes");
    const node = await nodes.findOne({ _id: session.nodeId });
    if (!node || !verifyDeviceSignature(node.publicKey, raw, signature)) return Response.json({ error: "Signature does not match the node key." }, { status: 401 });
    if (body.code !== session.code) return Response.json({ error: "Wrong session code." }, { status: 401 });
    const dataHash = sha256Hex(raw);
    if (session.dataHash === dataHash) return Response.json({ ok: true, already: true, status: session.status });
    if (session.status !== "running") return Response.json({ error: "This session isn't recording." }, { status: 409 });

    const channels: SessionDoc["channels"] = [];
    for (const item of Array.isArray(body.channels) ? (body.channels as Record<string, unknown>[]) : []) {
      const sensor = item.sensor;
      const configured = node.sensors.find((entry) => entry.sensor === sensor && entry.pin === item.gpio);
      const rawValues = intArray(item.raw, 0, 4095);
      const mv = intArray(item.mv, 0, 3600);
      if (!configured || !rawValues || !mv) return Response.json({ error: "A channel doesn't match the node's sensors or has invalid values." }, { status: 400 });
      channels.push({ sensor: sensor as SensorName, gpio: configured.pin, raw: rawValues, mv });
    }
    const sameBoot = body.boot_id === session.bootId;
    const result = evaluateSession({
      kind: session.kind,
      firmware: typeof body.firmware === "string" ? body.firmware : session.firmware ?? "0.0.0",
      protocol: session.protocol,
      intervalMs: typeof body.interval_ms === "number" ? body.interval_ms : 0,
      uptimeAtStartMs: typeof body.uptime_start_ms === "number" ? body.uptime_start_ms : 0,
      // A different boot means the node restarted mid-session: make the continuity check fail.
      uptimeAtEndMs: sameBoot && typeof body.uptime_end_ms === "number" ? body.uptime_end_ms : 0,
      channels,
      calibration: node.calibration
        ? { blankPeak: node.calibration.blank?.peaks ?? {}, referencePeak: node.calibration.reference?.peaks ?? {} }
        : null,
    });
    // Server-side clock: the recording must have taken (almost) the protocol's real time since the
    // node's start acknowledgement, so a pre-made recording can't be delivered instantly.
    const now = new Date();
    const wallMs = session.startReceivedAt ? now.getTime() - session.startReceivedAt.getTime() : 0;
    const neededMs = protocolMs(session.protocol) * 0.9;
    result.checks.push({ id: "wall-clock", gate: 1, ok: wallMs >= neededMs, detail: `Delivered ${Math.round(wallMs / 1000)} s after the node started (the protocol takes ${Math.round(protocolMs(session.protocol) / 1000)} s).` });
    result.passed = result.checks.every((check) => check.ok);
    const status: SessionDoc["status"] = !result.passed ? "rejected" : session.kind === "sample" ? "unverified" : "calibrated";
    await sessions.updateOne(
      { _id: session._id, status: "running" },
      {
        $set: {
          status,
          finishedAt: now,
          channels,
          result,
          dataHash,
          uptimeAtEndMs: typeof body.uptime_end_ms === "number" ? body.uptime_end_ms : null,
          failure: result.passed ? null : result.checks.find((check) => !check.ok)?.detail ?? null,
        },
      },
    );
    if (status === "calibrated") {
      const peaks = Object.fromEntries(result.features.map((item) => [item.sensor, item.peak]));
      await nodes.updateOne({ _id: node._id }, { $set: { [`calibration.${session.kind}`]: { sessionId: id, at: now, peaks } } });
    }
    await db.collection<ActivityDoc>("activity").insertOne({
      ts: now,
      kind: "event",
      nodeId: node._id,
      text:
        status === "rejected"
          ? `recorded a ${session.kind === "sample" ? `“${session.labelName}” sample` : session.kind} that didn't pass the checks`
          : session.kind === "sample"
            ? `recorded a “${session.labelName}” sample (passed checks, awaiting label evidence)`
            : `calibrated with a ${session.kind === "blank" ? "blank" : "ethanol reference"}`,
      ref: id,
    });
    return Response.json({ ok: true, status, passed: result.passed });
  } catch (error) {
    console.error("Session data failed.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
