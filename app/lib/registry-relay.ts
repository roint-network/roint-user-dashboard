import "server-only";

import type { Db, ObjectId } from "mongodb";
import type { chainClients } from "./chain.ts";
import { derToLowS, publicKeyXY } from "./node-crypto.ts";
import type { ActivityDoc, NodeDoc, OnChainState, TransferDoc } from "./network-db.ts";
import { NODE_REGISTRY_ABI } from "./registry-abi.ts";

type Clients = ReturnType<typeof chainClients>;
const MAX_ATTEMPTS = 5;
const PER_RUN = 3;

function transient(message: string) {
  return /insufficient funds|fetch failed|HTTP request failed|timed? ?out|ECONNREFUSED|nonce too low|replacement/i.test(message);
}

/**
 * Relays joins and transfers to NodeRegistry from the anchor wallet (paying the gas, so
 * owners never need tokens). The contract re-checks every signature itself; this only
 * delivers them. Registrations go first, then transfers in nonce order.
 */
export async function relayRegistry(db: Db, clients: Clients, registry: string, chainId: number, chainName: string) {
  const nodes = db.collection<NodeDoc>("nodes");
  const transfers = db.collection<TransferDoc>("transfers");
  const address = registry as `0x${string}`;
  const now = new Date();
  const fresh = (): OnChainState => ({ registry, chainId, status: "queued", txHash: null, blockNumber: null, error: null, attempts: 0, at: now });

  // Confirm what was sent.
  for (const node of await nodes.find({ "onChain.status": "submitted", "onChain.registry": registry }).limit(10).toArray()) {
    const receipt = await clients.publicClient.getTransactionReceipt({ hash: node.onChain!.txHash as `0x${string}` }).catch(() => null);
    if (!receipt) continue;
    await nodes.updateOne({ _id: node._id }, { $set: receipt.status === "success" ? { "onChain.status": "confirmed", "onChain.blockNumber": Number(receipt.blockNumber) } : { "onChain.status": "failed", "onChain.error": "The transaction reverted." } });
    if (receipt.status === "success") await db.collection<ActivityDoc>("activity").insertOne({ ts: new Date(), kind: "anchor", nodeId: node._id, text: `registered on-chain in ${chainName}'s node registry`, ref: node.onChain!.txHash });
  }
  for (const transfer of await transfers.find({ "onChain.status": "submitted", "onChain.registry": registry }).limit(10).toArray()) {
    const receipt = await clients.publicClient.getTransactionReceipt({ hash: transfer.onChain!.txHash as `0x${string}` }).catch(() => null);
    if (!receipt) continue;
    await transfers.updateOne({ _id: transfer._id as ObjectId }, { $set: receipt.status === "success" ? { "onChain.status": "confirmed", "onChain.blockNumber": Number(receipt.blockNumber) } : { "onChain.status": "failed", "onChain.error": "The transaction reverted." } });
  }

  // Register nodes that have a claim but no registration on this registry yet.
  const pending = await nodes
    .find(
      {
        claim: { $exists: true },
        status: { $ne: "revoked" },
        $or: [{ onChain: { $exists: false } }, { "onChain.registry": { $ne: registry } }, { "onChain.status": { $in: ["queued", "failed"] }, "onChain.attempts": { $lt: MAX_ATTEMPTS } }],
      },
      { sort: { createdAt: 1 }, limit: PER_RUN },
    )
    .toArray();
  for (const node of pending) {
    const state = node.onChain?.registry === registry ? node.onChain : fresh();
    const claim = node.claim!;
    try {
      const existing = await clients.publicClient.readContract({ address, abi: NODE_REGISTRY_ABI, functionName: "getNode", args: [`0x${node._id}`] });
      if (existing.owner !== "0x0000000000000000000000000000000000000000") {
        // Already on-chain (e.g. relayed by someone else): record it rather than resend.
        await nodes.updateOne({ _id: node._id }, { $set: { onChain: { ...state, status: "confirmed", error: null } } });
        continue;
      }
      const { qx, qy } = publicKeyXY(node.publicKey);
      const { r, s } = derToLowS(claim.deviceSignature);
      const txHash = await clients.walletClient!.writeContract({
        address,
        abi: NODE_REGISTRY_ABI,
        functionName: "registerNode",
        args: [`0x${node._id}`, qx, qy, `0x${claim.challenge}`, r, s, claim.owner as `0x${string}`, claim.ownerSignature as `0x${string}`],
      });
      await nodes.updateOne({ _id: node._id }, { $set: { onChain: { ...state, status: "submitted", txHash, error: null, attempts: state.attempts + 1, at: new Date() } } });
    } catch (error) {
      const message = (error instanceof Error ? (error as { shortMessage?: string }).shortMessage ?? error.message : "Transaction failed.").slice(0, 300);
      await nodes.updateOne({ _id: node._id }, { $set: { onChain: { ...state, status: "failed", error: message, attempts: state.attempts + (transient(message) ? 0 : 1), at: new Date() } } });
      if (transient(message)) return;
    }
  }

  // Transfers whose node is registered, in nonce order.
  const accepted = await transfers
    .find({ status: "accepted", $or: [{ onChain: null }, { "onChain.registry": { $ne: registry } }, { "onChain.status": { $in: ["queued", "failed"] }, "onChain.attempts": { $lt: MAX_ATTEMPTS } }] }, { sort: { nodeId: 1, nonce: 1 }, limit: PER_RUN })
    .toArray();
  for (const transfer of accepted) {
    const node = await nodes.findOne({ _id: transfer.nodeId }, { projection: { onChain: 1 } });
    if (node?.onChain?.registry !== registry || node.onChain.status !== "confirmed") continue;
    const state = transfer.onChain?.registry === registry ? transfer.onChain : fresh();
    try {
      const current = await clients.publicClient.readContract({ address, abi: NODE_REGISTRY_ABI, functionName: "getNode", args: [`0x${transfer.nodeId}`] });
      if (Number(current.transferNonce) > transfer.nonce) {
        await transfers.updateOne({ _id: transfer._id as ObjectId }, { $set: { onChain: { ...state, status: "confirmed", error: null } } });
        continue;
      }
      if (Number(current.transferNonce) < transfer.nonce) continue; // an earlier transfer goes first
      const txHash = await clients.walletClient!.writeContract({
        address,
        abi: NODE_REGISTRY_ABI,
        functionName: "transferNode",
        args: [`0x${transfer.nodeId}`, transfer.to as `0x${string}`, transfer.offerSignature as `0x${string}`, transfer.acceptSignature as `0x${string}`],
      });
      await transfers.updateOne({ _id: transfer._id as ObjectId }, { $set: { onChain: { ...state, status: "submitted", txHash, error: null, attempts: state.attempts + 1, at: new Date() } } });
    } catch (error) {
      const message = (error instanceof Error ? (error as { shortMessage?: string }).shortMessage ?? error.message : "Transaction failed.").slice(0, 300);
      await transfers.updateOne({ _id: transfer._id as ObjectId }, { $set: { onChain: { ...state, status: "failed", error: message, attempts: state.attempts + (transient(message) ? 0 : 1), at: new Date() } } });
      if (transient(message)) return;
    }
  }
}
