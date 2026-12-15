import { isAddress, isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type NodeDoc, type TransferDoc, type WalletDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { transferMessage } from "@/app/lib/ownership";
import { OFFER_DAYS, publicTransfer } from "@/app/lib/transfers";

function reply(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** The node's open or most recent transfer, plus the nonce the next offer must sign. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return reply(400, { error: "Invalid node ID." });
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id }, { projection: { owner: 1, transferNonce: 1, ownerHistory: 1, status: 1 } });
    if (!node || node.status === "revoked") return reply(404, { error: "Node not found." });
    const latest = await db.collection<TransferDoc>("transfers").findOne({ nodeId: id }, { sort: { createdAt: -1 } });
    return reply(200, {
      owner: node.owner,
      nonce: node.transferNonce ?? 0,
      transfer: latest ? publicTransfer(latest) : null,
      history: (node.ownerHistory ?? []).map((item) => ({ owner: item.owner, since: item.since.toISOString(), via: item.via })),
    });
  } catch (error) {
    console.error("Could not read transfer.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}

/**
 * The owner offers the node to another wallet by signing the transfer text for the node's
 * current nonce. Nothing changes until the recipient accepts; a newer offer replaces this one.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return reply(400, { error: "Invalid node ID." });
  let body: { to?: unknown; signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return reply(400, { error: "Body must be valid JSON." });
  }
  if (typeof body.to !== "string" || !isAddress(body.to)) return reply(400, { error: "Enter the recipient's wallet address (0x…)." });
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return reply(400, { error: "A wallet signature is required." });
  const to = body.to.toLowerCase();
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id });
    if (!node || node.status === "revoked") return reply(404, { error: "Node not found." });
    if (node.status === "suspended") return reply(409, { error: "A suspended node can't be transferred." });
    if (to === node.owner) return reply(400, { error: "That's already the owner." });
    const recipient = await db.collection<WalletDoc>("wallets").findOne({ _id: to }, { projection: { banned: 1 } });
    if (recipient?.banned) return reply(403, { error: "That wallet can't receive nodes." });
    const nonce = node.transferNonce ?? 0;
    const ok = await verifyMessage({ address: node.owner as `0x${string}`, message: transferMessage(id, node.owner, to, nonce), signature: body.signature as `0x${string}` }).catch(() => false);
    if (!ok) return reply(401, { error: "Only the node's owner can offer it." });
    const now = new Date();
    const transfers = db.collection<TransferDoc>("transfers");
    await transfers.updateMany({ nodeId: id, status: "offered" }, { $set: { status: "cancelled" } });
    const doc: TransferDoc = {
      nodeId: id,
      from: node.owner,
      to,
      nonce,
      offerSignature: body.signature,
      acceptSignature: null,
      status: "offered",
      createdAt: now,
      expiresAt: new Date(now.getTime() + OFFER_DAYS * 24 * 3600 * 1000),
      acceptedAt: null,
      onChain: null,
    };
    const { insertedId } = await transfers.insertOne(doc);
    return reply(200, { transfer: publicTransfer({ ...doc, _id: insertedId }) });
  } catch (error) {
    console.error("Could not create transfer.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}
