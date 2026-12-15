import "server-only";

import type { TransferDoc } from "./network-db.ts";

/** Offers stay open for a week; after that the owner offers again. */
export const OFFER_DAYS = 7;

export function publicTransfer(transfer: TransferDoc) {
  return {
    id: transfer._id!.toHexString(),
    nodeId: transfer.nodeId,
    from: transfer.from,
    to: transfer.to,
    nonce: transfer.nonce,
    status: transfer.status === "offered" && transfer.expiresAt.getTime() < Date.now() ? ("expired" as const) : transfer.status,
    createdAt: transfer.createdAt.toISOString(),
    expiresAt: transfer.expiresAt.toISOString(),
    acceptedAt: transfer.acceptedAt?.toISOString() ?? null,
    onChain: transfer.onChain ? { status: transfer.onChain.status, txHash: transfer.onChain.txHash, blockNumber: transfer.onChain.blockNumber, chainId: transfer.onChain.chainId } : null,
  };
}
