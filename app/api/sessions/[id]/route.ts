import { ObjectId } from "mongodb";
import { connection } from "next/server";
import { networkDb, type SessionDoc } from "@/app/lib/network-db";
import { publicSession, settleSessions } from "@/app/lib/session-server";

/** One session with its full recording (open data) and gate results. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid session ID." }, { status: 400 });
  try {
    const db = await networkDb();
    const sessions = db.collection<SessionDoc>("sessions");
    const found = await sessions.findOne({ _id: new ObjectId(id) }, { projection: { nodeId: 1 } });
    if (!found) return Response.json({ error: "Session not found." }, { status: 404 });
    await settleSessions(db, { nodeId: found.nodeId });
    const session = await sessions.findOne({ _id: new ObjectId(id) });
    return Response.json({ session: publicSession(session!, true), serverTime: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not read session.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
