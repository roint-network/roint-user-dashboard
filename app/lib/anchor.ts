import "server-only";

import { createHash } from "node:crypto";
import type { Db, ObjectId } from "mongodb";
import { toHex } from "viem";
import { chainClients } from "./chain.ts";
import { anchorPayload, completedDays, DATASET_HEADER, datasetLine, datasetPayload, modelPayload } from "./chain-proof.ts";
import { MAX_BACKFILL_MS } from "./ingest.ts";
import { ipfsConfigured, pinFile } from "./ipfs.ts";
import { merkleRoot } from "./merkle.ts";
import { relayRegistry } from "./registry-relay.ts";
import { MODEL_COMMITMENTS } from "./model-registry.ts";
import { publishRewards } from "./reward-publish.ts";
import type { ActivityDoc, AnchorDoc, DatasetDoc, NodeDoc, ReadingDoc, UploadDoc } from "./network-db.ts";
import { activeChain } from "./settings.ts";
import { getSettings } from "./settings-server.ts";

const MAX_UPLOADS_PER_BATCH = 5000;
/** Sends per run, so a backlog drains steadily without bursts of transactions. */
const MAX_SENDS_PER_RUN = 3;
const MAX_ATTEMPTS = 8;
/** Talk to the chain at most this often; uploads arrive every few seconds. */
const CHAIN_EVERY_MS = 20_000;
/** Below this the wallet can't pay for a commitment (0.001 of the native token). */
const MIN_BALANCE_WEI = BigInt(10) ** BigInt(15);

type Meta = { _id: string; lockedUntil: Date; lastAnchorAt: Date | null; lastChainAt?: Date | null; walletNote?: string | null };

/**
 * Runs after uploads (and from the admin "seal now"), under a lock so only one server works at once:
 *  1. seal: every not-yet-anchored upload into one Merkle root, at most every N minutes;
 *  2. open data: hash each finished UTC day's readings as a CSV and queue that hash too;
 *  3. send: write queued roots/hashes on-chain as 0-value transactions from the anchor wallet;
 *  4. confirm: record the block of sent transactions once they are mined.
 * Without ROINT_ANCHOR_PRIVATE_KEY steps 1–2 still run, so nothing is skipped; the queue is
 * sent as soon as a key is configured.
 */
export async function maybeAnchor(db: Db, force = false): Promise<AnchorDoc | null> {
  const settings = await getSettings();
  if (!settings.anchoringEnabled && !force) return null;
  const meta = db.collection<Meta>("meta");
  const now = new Date();
  await meta.updateOne({ _id: "anchor" }, { $setOnInsert: { lockedUntil: new Date(0), lastAnchorAt: null } }, { upsert: true });
  const lock = await meta.findOneAndUpdate({ _id: "anchor", lockedUntil: { $lt: now } }, { $set: { lockedUntil: new Date(now.getTime() + 60_000) } });
  if (!lock) return null;
  try {
    const due = force || !lock.lastAnchorAt || now.getTime() - lock.lastAnchorAt.getTime() >= settings.anchorIntervalMinutes * 60_000;
    const sealed = due ? await sealUploads(db, now) : null;
    if (due) await meta.updateOne({ _id: "anchor" }, { $set: { lastAnchorAt: now } });
    await sealDataset(db, now);
    await queueModelCommitments(db, now);
    const target = activeChain(settings);
    const clients = chainClients(target);
    const chainDue = force || !lock.lastChainAt || now.getTime() - lock.lastChainAt.getTime() >= CHAIN_EVERY_MS;
    if (clients.walletClient && chainDue) {
      await meta.updateOne({ _id: "anchor" }, { $set: { lastChainAt: now } });
      const balance = await clients.publicClient.getBalance({ address: clients.account!.address }).catch(() => null);
      // An empty wallet is not a failed commitment: wait for funds without using up retries.
      if (balance !== null && balance >= MIN_BALANCE_WEI) {
        await sendQueued(db, clients, target.chainId, target.name);
        if (target.registryAddress) await relayRegistry(db, clients, target.registryAddress, target.chainId, target.name);
        // Reward roots are independent of data proofs: a failure here never blocks anchoring.
        if (target.distributorAddress) {
          await publishRewards(db, clients, target.distributorAddress, target.chainId, target.name).catch((error: unknown) => console.error("Publishing rewards failed.", error));
        }
      }
      await meta.updateOne({ _id: "anchor" }, { $set: { walletNote: balance === null ? "RPC unreachable" : balance < MIN_BALANCE_WEI ? "needs funds" : null } });
      await confirmSent(db, clients);
    }
    return sealed;
  } finally {
    await meta.updateOne({ _id: "anchor" }, { $set: { lockedUntil: new Date(0) } });
  }
}

async function sealUploads(db: Db, now: Date): Promise<AnchorDoc | null> {
  const readings = db.collection<ReadingDoc>("readings");
  const pending = await readings
    .aggregate<{ _id: string; ts: Date }>([
      { $match: { anchorId: { $exists: false } } },
      { $group: { _id: "$uploadHash", ts: { $min: "$ts" } } },
      { $sort: { ts: 1, _id: 1 } },
      { $limit: MAX_UPLOADS_PER_BATCH },
    ])
    .toArray();
  if (pending.length === 0) return null;
  const root = merkleRoot(pending.map((item) => item._id));
  const anchor: AnchorDoc = {
    kind: "uploads",
    root,
    uploads: pending.length,
    firstTs: pending[0]!.ts,
    lastTs: pending.at(-1)!.ts,
    createdAt: now,
    status: "awaiting-key",
    txHash: null,
    error: null,
    attempts: 0,
  };
  const { insertedId } = await db.collection<AnchorDoc>("anchors").insertOne(anchor);
  await readings.updateMany({ uploadHash: { $in: pending.map((item) => item._id) } }, { $set: { anchorId: insertedId } });
  await db.collection<ActivityDoc>("activity").insertOne({ ts: now, kind: "anchor", nodeId: null, text: `sealed ${pending.length} uploads into Merkle root ${root.slice(0, 10)}…`, ref: root });
  return { ...anchor, _id: insertedId };
}

/**
 * Calls `onRow` for each reading of one UTC day, in the published order. With `sealedAt` (a
 * published day), readings whose upload arrived after sealing are left out, so every export
 * (CSV, Parquet) contains exactly the rows whose CSV hash is on-chain.
 */
export async function forEachDatasetRow(db: Db, day: string, onRow: (row: ReadingDoc) => void | Promise<void>, sealedAt?: Date): Promise<void> {
  const start = new Date(`${day}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  const late = sealedAt
    ? new Set((await db.collection<UploadDoc>("uploads").find({ ts: { $gte: start, $lt: end }, receivedAt: { $gt: sealedAt } }, { projection: { _id: 1 } }).toArray()).map((upload) => upload._id))
    : new Set<string>();
  // Open datasets are real data only: rows from simulated nodes (the demo network) are left out.
  const simulated = (await db.collection<NodeDoc>("nodes").find({ simulated: true }, { projection: { _id: 1 } }).toArray()).map((node) => node._id);
  const cursor = db.collection<ReadingDoc>("readings").find({ ts: { $gte: start, $lt: end }, ...(simulated.length ? { nodeId: { $nin: simulated } } : {}) }, { sort: { ts: 1, uploadHash: 1, gpio: 1 } });
  for await (const row of cursor) if (!late.has(row.uploadHash)) await onRow(row);
}

/** Streams one UTC day in the open-data CSV format (the format whose SHA-256 is committed on-chain). */
export async function streamDataset(db: Db, day: string, onLine: (line: string) => void | Promise<void>, sealedAt?: Date): Promise<void> {
  await onLine(`${DATASET_HEADER}\n`);
  await forEachDatasetRow(db, day, (row) => onLine(`${datasetLine(row)}\n`), sealedAt);
}

/** Hashes the oldest finished day that has no dataset yet, and queues that hash for the chain. */
async function sealDataset(db: Db, now: Date) {
  const first = await db.collection<ReadingDoc>("readings").findOne({}, { sort: { ts: 1 }, projection: { ts: 1 } });
  if (!first) return;
  const done = new Set(await db.collection<DatasetDoc>("datasets").distinct("_id"));
  // A day is final only once no buffered (offline) upload can still be dated into it.
  const day = completedDays(first.ts, new Date(now.getTime() - MAX_BACKFILL_MS)).find((candidate) => !done.has(candidate));
  if (!day) return;
  const hash = createHash("sha256");
  let rows = -1;
  let bytes = 0;
  await streamDataset(db, day, (line) => {
    hash.update(line);
    rows += 1;
    bytes += Buffer.byteLength(line);
  });
  const sha256 = hash.digest("hex");
  const anchor: AnchorDoc = {
    kind: "dataset",
    dataset: { day, sha256, rows, bytes },
    root: sha256,
    uploads: 0,
    firstTs: new Date(`${day}T00:00:00.000Z`),
    lastTs: new Date(`${day}T23:59:59.999Z`),
    createdAt: now,
    status: "awaiting-key",
    txHash: null,
    error: null,
    attempts: 0,
  };
  const { insertedId } = await db.collection<AnchorDoc>("anchors").insertOne(anchor);
  await db.collection<DatasetDoc>("datasets").insertOne({ _id: day, sha256, rows, bytes, createdAt: now, anchorId: insertedId });
  await db.collection<ActivityDoc>("activity").insertOne({ ts: now, kind: "anchor", nodeId: null, text: `published the open dataset for ${day} (${rows.toLocaleString()} readings)`, ref: sha256 });
}

type Clients = ReturnType<typeof chainClients>;

/** The transaction data for a commitment of any kind. */
export function commitmentPayload(anchor: AnchorDoc): string {
  if (anchor.kind === "dataset" && anchor.dataset) return datasetPayload(anchor.dataset.day, anchor.dataset.sha256, anchor.dataset.cid);
  if (anchor.kind === "model" && anchor.model) return modelPayload(anchor.model.id, anchor.model.version, anchor.model.fingerprint);
  return anchorPayload(anchor.root);
}

/** Queues one commitment per AI module version (fingerprint) that isn't committed yet. */
async function queueModelCommitments(db: Db, now: Date) {
  const anchors = db.collection<AnchorDoc>("anchors");
  for (const model of MODEL_COMMITMENTS) {
    if (await anchors.findOne({ kind: "model", "model.fingerprint": model.fingerprint }, { projection: { _id: 1 } })) continue;
    await anchors.insertOne({ kind: "model", model, root: model.fingerprint, uploads: 0, firstTs: now, lastTs: now, createdAt: now, status: "awaiting-key", txHash: null, error: null, attempts: 0 });
    await db.collection<ActivityDoc>("activity").insertOne({ ts: now, kind: "anchor", nodeId: null, text: `published AI module ${model.id} ${model.version} (fingerprint ${model.fingerprint.slice(0, 10)}…)`, ref: model.fingerprint });
  }
}

/** Rebuilds the day's CSV (byte-identical to the hashed file), pins it, and records the CID. */
async function pinDataset(db: Db, day: string, sha256: string): Promise<string | null> {
  const chunks: Buffer[] = [];
  const dataset = await db.collection<DatasetDoc>("datasets").findOne({ _id: day }, { projection: { createdAt: 1 } });
  await streamDataset(db, day, (line) => void chunks.push(Buffer.from(line)), dataset?.createdAt);
  const file = Buffer.concat(chunks);
  if (createHash("sha256").update(file).digest("hex") !== sha256) {
    await db.collection<DatasetDoc>("datasets").updateOne({ _id: day }, { $set: { pinError: "The rebuilt file no longer matches its hash." } });
    return null;
  }
  try {
    const cid = await pinFile(`roint-${day}.csv`, file);
    await db.collection<DatasetDoc>("datasets").updateOne({ _id: day }, { $set: { cid, pinError: null } });
    return cid;
  } catch (error) {
    await db.collection<DatasetDoc>("datasets").updateOne({ _id: day }, { $set: { pinError: error instanceof Error ? error.message.slice(0, 200) : "Pinning failed." } });
    return null;
  }
}

/** Sends sealed-but-unsent commitments, oldest first, one transaction each. */
async function sendQueued(db: Db, clients: Clients, chainId: number, chainName: string) {
  const anchors = db.collection<AnchorDoc>("anchors");
  const queue = await anchors
    .find({ status: { $in: ["awaiting-key", "failed"] }, attempts: { $not: { $gte: MAX_ATTEMPTS } } }, { sort: { createdAt: 1 }, limit: MAX_SENDS_PER_RUN })
    .toArray();
  for (const anchor of queue) {
    // With IPFS configured, pin the day's file first so the transaction can carry its CID.
    if (anchor.kind === "dataset" && anchor.dataset && !anchor.dataset.cid && ipfsConfigured()) {
      const cid = await pinDataset(db, anchor.dataset.day, anchor.dataset.sha256);
      if (!cid) break; // try again next run; the transaction waits for the pin
      anchor.dataset.cid = cid;
      await anchors.updateOne({ _id: anchor._id as ObjectId }, { $set: { "dataset.cid": cid } });
    }
    const data = commitmentPayload(anchor);
    try {
      const txHash = await clients.walletClient!.sendTransaction({ to: clients.account!.address, value: BigInt(0), data: toHex(data) });
      await anchors.updateOne(
        { _id: anchor._id as ObjectId },
        { $set: { status: "submitted", txHash, from: clients.account!.address.toLowerCase(), chainId, submittedAt: new Date(), error: null }, $inc: { attempts: 1 } },
      );
      await db.collection<ActivityDoc>("activity").insertOne({
        ts: new Date(),
        kind: "anchor",
        nodeId: null,
        text: anchor.kind === "dataset" ? `committed the ${anchor.dataset?.day} open dataset on ${chainName}` : anchor.kind === "model" ? `committed AI module ${anchor.model?.id} ${anchor.model?.version} on ${chainName}` : `anchored ${anchor.uploads} uploads on ${chainName}`,
        ref: txHash,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Transaction failed.";
      // Funding and connectivity problems are the operator's to fix; they don't count as attempts.
      const transient = /insufficient funds|fetch failed|HTTP request failed|timed? ?out|ECONNREFUSED/i.test(message);
      await anchors.updateOne({ _id: anchor._id as ObjectId }, { $set: { status: "failed", error: message.slice(0, 300) }, $inc: { attempts: transient ? 0 : 1 } });
      // Out of funds or RPC down: stop for this run instead of failing the whole queue.
      break;
    }
  }
}

/** Records the block of sent transactions; a reverted one goes back to the queue. */
async function confirmSent(db: Db, clients: Clients) {
  const anchors = db.collection<AnchorDoc>("anchors");
  const sent = await anchors.find({ status: "submitted", txHash: { $ne: null } }, { sort: { submittedAt: 1 }, limit: 10 }).toArray();
  for (const anchor of sent) {
    const receipt = await clients.publicClient.getTransactionReceipt({ hash: anchor.txHash as `0x${string}` }).catch(() => null);
    if (!receipt) continue;
    if (receipt.status !== "success") {
      await anchors.updateOne({ _id: anchor._id as ObjectId }, { $set: { status: "failed", error: "The transaction reverted." } });
      continue;
    }
    const block = await clients.publicClient.getBlock({ blockNumber: receipt.blockNumber }).catch(() => null);
    await anchors.updateOne(
      { _id: anchor._id as ObjectId },
      { $set: { status: "confirmed", blockNumber: Number(receipt.blockNumber), blockTime: block ? new Date(Number(block.timestamp) * 1000) : null } },
    );
  }
}
