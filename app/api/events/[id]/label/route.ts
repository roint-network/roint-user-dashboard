import { ObjectId } from "mongodb";
import { isHex as isEvmHex, verifyMessage } from "viem";
import { SMELL_LABELS } from "@/app/lib/knn";
import { labelMessage } from "@/app/lib/ownership";
import { networkDb, type ActivityDoc, type EventDoc } from "@/app/lib/network-db";
import { invalidateModel } from "@/app/lib/smell-model";

/**
 * The node's owner names what they smelled during an event. The wallet signature proves
 * it's the owner; each label becomes a training example for the community smell model.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid event ID." }, { status: 400 });
  let body: { label?: unknown; signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  if (typeof body.label !== "string" || !SMELL_LABELS.includes(body.label as (typeof SMELL_LABELS)[number])) {
    return Response.json({ error: "Choose one of the listed smell labels." }, { status: 400 });
  }
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) {
    return Response.json({ error: "A wallet signature is required." }, { status: 400 });
  }
  try {
    const db = await networkDb();
    const events = db.collection<EventDoc>("events");
    const event = await events.findOne({ _id: new ObjectId(id) });
    if (!event) return Response.json({ error: "Event not found." }, { status: 404 });
    const ok = await verifyMessage({
      address: event.owner as `0x${string}`,
      message: labelMessage(id, body.label),
      signature: body.signature as `0x${string}`,
    }).catch(() => false);
    if (!ok) return Response.json({ error: "Only the node's owner can label its events." }, { status: 401 });

    const now = new Date();
    await events.updateOne({ _id: event._id }, { $set: { label: { name: body.label, at: now } } });
    await db.collection<ActivityDoc>("activity").insertOne({
      ts: now,
      kind: "label",
      nodeId: event.nodeId,
      text: `labelled a smell event as “${body.label}”`,
      ref: id,
    });
    invalidateModel();
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Could not label event.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
