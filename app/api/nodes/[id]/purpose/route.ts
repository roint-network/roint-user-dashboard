import { isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type ActivityDoc, type NodeDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { purposeMessage, type NodePurpose } from "@/app/lib/sessions";

/** The owner chooses what the node is for: environment monitoring, sample collection, or both. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as { purpose?: unknown; issuedAt?: unknown; signature?: unknown };
  const purpose = body.purpose as NodePurpose;
  if (purpose !== "environment" && purpose !== "samples" && purpose !== "both") return Response.json({ error: "Choose environment, samples, or both." }, { status: 400 });
  if (typeof body.issuedAt !== "string" || Math.abs(Date.now() - Date.parse(body.issuedAt)) > 10 * 60 * 1000) return Response.json({ error: "This change has expired. Try again." }, { status: 400 });
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return Response.json({ error: "A wallet signature is required." }, { status: 400 });
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id }, { projection: { owner: 1, status: 1, purpose: 1 } });
    if (!node || node.status === "revoked") return Response.json({ error: "Node not found." }, { status: 404 });
    const ok = await verifyMessage({ address: node.owner as `0x${string}`, message: purposeMessage(id, purpose, body.issuedAt), signature: body.signature as `0x${string}` }).catch(() => false);
    if (!ok) return Response.json({ error: "Only the node's owner can change its purpose." }, { status: 401 });
    await db.collection<NodeDoc>("nodes").updateOne({ _id: id }, { $set: { purpose, updatedAt: new Date() } });
    if ((node.purpose ?? "environment") !== purpose) {
      const label = purpose === "environment" ? "environment monitoring" : purpose === "samples" ? "sample collection" : "environment monitoring and sample collection";
      await db.collection<ActivityDoc>("activity").insertOne({ ts: new Date(), kind: "joined", nodeId: id, text: `is now used for ${label}`, ref: null });
    }
    return Response.json({ ok: true, purpose });
  } catch (error) {
    console.error("Could not change purpose.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
