import { isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type TransferDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { transferCancelMessage } from "@/app/lib/ownership";

/** The owner withdraws an open offer (signed), before the recipient accepts. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as { signature?: unknown };
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return Response.json({ error: "A wallet signature is required." }, { status: 400 });
  try {
    const transfers = (await networkDb()).collection<TransferDoc>("transfers");
    const offer = await transfers.findOne({ nodeId: id, status: "offered" }, { sort: { createdAt: -1 } });
    if (!offer) return Response.json({ error: "There's no open offer." }, { status: 404 });
    const ok = await verifyMessage({ address: offer.from as `0x${string}`, message: transferCancelMessage(id, offer.nonce), signature: body.signature as `0x${string}` }).catch(() => false);
    if (!ok) return Response.json({ error: "Only the owner can cancel the offer." }, { status: 401 });
    await transfers.updateOne({ _id: offer._id }, { $set: { status: "cancelled" } });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Could not cancel transfer.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
