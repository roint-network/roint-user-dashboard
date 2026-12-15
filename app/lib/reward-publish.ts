import "server-only";

import type { Db } from "mongodb";
import type { chainClients } from "./chain.ts";
import type { ActivityDoc, RewardEpochDoc, WalletDoc } from "./network-db.ts";
import { REWARD_DISTRIBUTOR_ABI } from "./rewards-abi.ts";
import { buildRewardTree, rewardDataHash, UNIT_TO_WEI } from "./reward-tree.ts";

type Clients = ReturnType<typeof chainClients>;

/** How often a new reward root is published (daily; overridable for testing). */
export const REWARD_EPOCH_MS = Number(process.env.ROINT_REWARD_EPOCH_MS ?? 24 * 3600 * 1000);
const MAX_ATTEMPTS = 5;

function errorText(error: unknown): string {
  return (error instanceof Error ? (error as { shortMessage?: string }).shortMessage ?? error.message : "Transaction failed.").slice(0, 300);
}

/**
 * Publishes each wallet's total earned tROINT as one Merkle root on the RewardDistributor,
 * from the anchor wallet (which holds PUBLISHER_ROLE). Owners then claim on-chain with a proof.
 *  1. confirm a sent root and record when it becomes claimable;
 *  2. (re)send the latest unsent root;
 *  3. once per epoch, build a new root from the reward ledger if anything changed.
 * Totals only grow: a banned wallet keeps what it had earned before the ban. Simulated wallets are left out.
 */
export async function publishRewards(db: Db, clients: Clients, distributor: string, chainId: number, chainName: string) {
  const epochs = db.collection<RewardEpochDoc>("reward_epochs");
  const address = distributor as `0x${string}`;
  const key = distributor.toLowerCase();

  for (const sent of await epochs.find({ distributor: key, status: "submitted" }).toArray()) {
    const receipt = await clients.publicClient.getTransactionReceipt({ hash: sent.txHash as `0x${string}` }).catch(() => null);
    if (!receipt) continue;
    if (receipt.status !== "success") {
      await epochs.updateOne({ _id: sent._id }, { $set: { status: "failed", error: "The transaction reverted." } });
      continue;
    }
    const [block, delay] = await Promise.all([
      clients.publicClient.getBlock({ blockNumber: receipt.blockNumber }).catch(() => null),
      clients.publicClient.readContract({ address, abi: REWARD_DISTRIBUTOR_ABI, functionName: "delay" }).catch(() => null),
    ]);
    const activatesAt = block && delay !== null ? new Date((Number(block.timestamp) + Number(delay)) * 1000) : null;
    await epochs.updateOne({ _id: sent._id }, { $set: { status: "confirmed", blockNumber: Number(receipt.blockNumber), activatesAt, error: null } });
    await db.collection<ActivityDoc>("activity").insertOne({
      ts: new Date(),
      kind: "anchor",
      nodeId: null,
      text: `published reward root #${sent.number} on ${chainName}: ${sent.entries.length} wallets can claim tROINT${activatesAt ? ` from ${activatesAt.toISOString().slice(11, 16)} UTC` : ""}`,
      ref: sent.txHash,
    });
  }

  const last = await epochs.findOne({ distributor: key }, { sort: { number: -1 } });
  if (last && (last.status === "built" || (last.status === "failed" && last.attempts < MAX_ATTEMPTS))) {
    await send(db, clients, last);
    return;
  }
  if (last && last.status === "submitted") return;
  if (last && Date.now() - last.createdAt.getTime() < REWARD_EPOCH_MS) return;

  // Build the next root from the ledger.
  const previous = new Map((last?.entries ?? []).map((entry) => [entry.account.toLowerCase(), BigInt(entry.cumulative)]));
  // Simulated wallets earn off-chain only; they are never part of a claimable root.
  const wallets = await db.collection<WalletDoc>("wallets").find({ rewardUnits: { $gt: 0 }, simulated: { $ne: true } }, { projection: { rewardUnits: 1, banned: 1 } }).toArray();
  const seen = new Set<string>();
  const entries = wallets.map((wallet) => {
    seen.add(wallet._id);
    const before = previous.get(wallet._id) ?? BigInt(0);
    const now = BigInt(Math.floor(wallet.rewardUnits)) * UNIT_TO_WEI;
    return { account: wallet._id, cumulative: wallet.banned ? before : now > before ? now : before };
  });
  for (const [account, cumulative] of previous) if (!seen.has(account)) entries.push({ account, cumulative });
  const tree = buildRewardTree(entries);
  if (tree.entries.length === 0 || tree.root === last?.root) return;

  const [active, pending] = await Promise.all([
    clients.publicClient.readContract({ address, abi: REWARD_DISTRIBUTOR_ABI, functionName: "activeEpoch" }),
    clients.publicClient.readContract({ address, abi: REWARD_DISTRIBUTOR_ABI, functionName: "pendingEpoch" }),
  ]);
  const number = Math.max(last?.number ?? 0, Number(active.number), Number(pending.number)) + 1;
  const doc: RewardEpochDoc = {
    _id: `${key}:${number}`,
    distributor: key,
    chainId,
    number,
    root: tree.root,
    total: tree.total.toString(),
    entries: tree.entries.map((entry) => ({ account: entry.account, cumulative: entry.cumulative.toString() })),
    dataHash: rewardDataHash(tree.entries),
    createdAt: new Date(),
    status: "built",
    txHash: null,
    blockNumber: null,
    activatesAt: null,
    error: null,
    attempts: 0,
  };
  await epochs.insertOne(doc);
  await send(db, clients, doc);
}

async function send(db: Db, clients: Clients, doc: RewardEpochDoc) {
  const epochs = db.collection<RewardEpochDoc>("reward_epochs");
  try {
    // Simulate first: a limit the contract would reject (e.g. too large an increase) fails here, free.
    const { request } = await clients.publicClient.simulateContract({
      account: clients.account!,
      address: doc.distributor as `0x${string}`,
      abi: REWARD_DISTRIBUTOR_ABI,
      functionName: "publish",
      args: [BigInt(doc.number), doc.root as `0x${string}`, BigInt(doc.total), doc.dataHash as `0x${string}`],
    });
    const txHash = await clients.walletClient!.writeContract(request);
    await epochs.updateOne({ _id: doc._id }, { $set: { status: "submitted", txHash, error: null }, $inc: { attempts: 1 } });
  } catch (error) {
    const message = errorText(error);
    const transient = /insufficient funds|fetch failed|HTTP request failed|timed? ?out|ECONNREFUSED|nonce/i.test(message);
    await epochs.updateOne({ _id: doc._id }, { $set: { status: "failed", error: message }, $inc: { attempts: transient ? 0 : 1 } });
  }
}
