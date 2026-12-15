import { isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type ActivityDoc, type NodeDoc, type TransferDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { acceptanceMessage } from "@/app/lib/ownership";
import { publicTransfer } from "@/app/lib/transfers";

/**
 * The recipient accepts by signing the acceptance text. The node then belongs to them: new
 * rewards go to their wallet, while rewards already earned stay with the previous owner.
 * The two signatures are relayed to the on-chain NodeRegistry as one transfer.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  let body: { signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return Response.json({ error: "A wallet signature is required." }, { status: 400 });
  try {
    const db = await networkDb();
    const transfers = db.collection<TransferDoc>("transfers");
    const offer = await transfers.findOne({ nodeId: id, status: "offered" }, { sort: { createdAt: -1 } });
    if (!offer) return Response.json({ error: "There's no open offer for this node." }, { status: 404 });
    if (offer.expiresAt.getTime() < Date.now()) return Response.json({ error: "This offer expired. Ask the owner to offer it again." }, { status: 410 });
    const ok = await verifyMessage({ address: offer.to as `0x${string}`, message: acceptanceMessage(id, offer.from, offer.to, offer.nonce), signature: body.signature as `0x${string}` }).catch(() => false);
    if (!ok) return Response.json({ error: "Only the wallet the node was offered to can accept it." }, { status: 401 });

    const now = new Date();
    // Atomic: only if the node still belongs to the offerer at the same nonce.
    const moved = await db.collection<NodeDoc>("nodes").updateOne(
      { _id: id, owner: offer.from, $or: [{ transferNonce: offer.nonce }, ...(offer.nonce === 0 ? [{ transferNonce: { $exists: false } }] : [])] },
      { $set: { owner: offer.to, updatedAt: now, transferNonce: offer.nonce + 1 }, $push: { ownerHistory: { owner: offer.to, since: now, via: "transfer" } } },
    );
    if (moved.modifiedCount === 0) {
      await transfers.updateOne({ _id: offer._id }, { $set: { status: "cancelled" } });
      return Response.json({ error: "The node changed hands or the offer is out of date." }, { status: 409 });
    }
    await transfers.updateOne({ _id: offer._id }, { $set: { status: "accepted", acceptSignature: body.signature, acceptedAt: now } });
    await db.collection<ActivityDoc>("activity").insertOne({ ts: now, kind: "joined", nodeId: id, text: `changed owner to ${offer.to.slice(0, 6)}…${offer.to.slice(-4)}`, ref: offer.to });
    return Response.json({ ok: true, transfer: publicTransfer({ ...offer, status: "accepted", acceptSignature: body.signature, acceptedAt: now }) });
  } catch (error) {
    console.error("Could not accept transfer.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
