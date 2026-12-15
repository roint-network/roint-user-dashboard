import { ObjectId } from "mongodb";
import { networkDb, type NodeDoc, type SessionDoc } from "@/app/lib/network-db";
import { isHex, verifyDeviceSignature } from "@/app/lib/node-crypto";

/** The node confirms it started recording (signed by its key, with the session code). */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid session ID." }, { status: 400 });
  const signature = request.headers.get("x-roint-signature") ?? "";
  const raw = await request.text();
  if (!isHex(signature) || signature.length > 144 || raw.length > 2048) return Response.json({ error: "Missing signature or body too large." }, { status: 400 });
  let body: { node_id?: unknown; session_id?: unknown; code?: unknown; boot_id?: unknown; uptime_ms?: unknown; started_at?: unknown; firmware?: unknown };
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
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: session.nodeId }, { projection: { publicKey: 1 } });
    if (!node || !verifyDeviceSignature(node.publicKey, raw, signature)) return Response.json({ error: "Signature does not match the node key." }, { status: 401 });
    if (body.code !== session.code) return Response.json({ error: "Wrong session code." }, { status: 401 });
    if (session.status === "running" && session.bootId === body.boot_id) return Response.json({ ok: true, already: true });
    if (session.status !== "waiting" || session.expiresAt.getTime() < Date.now()) return Response.json({ error: "This session is no longer waiting." }, { status: 409 });
    const now = new Date();
    const startedAt = typeof body.started_at === "number" && Math.abs(body.started_at - now.getTime()) < 120_000 ? new Date(body.started_at) : now;
    await sessions.updateOne(
      { _id: session._id, status: "waiting" },
      {
        $set: {
          status: "running",
          startedAt,
          startReceivedAt: now,
          bootId: typeof body.boot_id === "string" ? body.boot_id.slice(0, 32) : null,
          firmware: typeof body.firmware === "string" ? body.firmware.slice(0, 32) : null,
          uptimeAtStartMs: typeof body.uptime_ms === "number" ? body.uptime_ms : null,
        },
      },
    );
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Session start failed.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
