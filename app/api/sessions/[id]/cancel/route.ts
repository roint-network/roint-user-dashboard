import { ObjectId } from "mongodb";
import { isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type SessionDoc } from "@/app/lib/network-db";
import { publicSession } from "@/app/lib/session-server";
import { cancelMessage } from "@/app/lib/sessions";

const MAX_SKEW_MS = 10 * 60 * 1000;

/** The owner stops a session that is waiting or recording. A late delivery from the node is then refused. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid session ID." }, { status: 400 });
  let body: { issuedAt?: unknown; signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  if (typeof body.issuedAt !== "string" || Number.isNaN(Date.parse(body.issuedAt)) || Math.abs(Date.now() - Date.parse(body.issuedAt)) > MAX_SKEW_MS) {
    return Response.json({ error: "This request has expired. Try again." }, { status: 400 });
  }
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return Response.json({ error: "A wallet signature is required." }, { status: 400 });
  try {
    const db = await networkDb();
    const sessions = db.collection<SessionDoc>("sessions");
    const session = await sessions.findOne({ _id: new ObjectId(id) });
    if (!session) return Response.json({ error: "Session not found." }, { status: 404 });
    const ok = await verifyMessage({ address: session.owner as `0x${string}`, message: cancelMessage(id, body.issuedAt), signature: body.signature as `0x${string}` }).catch(() => false);
    if (!ok) return Response.json({ error: "Only the node's owner can cancel this session." }, { status: 401 });
    if (session.status !== "waiting" && session.status !== "running") return Response.json({ session: publicSession(session) });
    const now = new Date();
    await sessions.updateOne({ _id: session._id, status: { $in: ["waiting", "running"] } }, { $set: { status: "failed", finishedAt: now, failure: "Cancelled by the owner." } });
    const updated = await sessions.findOne({ _id: session._id });
    return Response.json({ session: publicSession(updated!) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not cancel session.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
