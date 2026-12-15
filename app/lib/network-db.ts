import "server-only";

import { MongoClient, type Binary, type Db, type ObjectId } from "mongodb";
import type { ChannelState } from "./air.ts";
import type { SensorName } from "./ingest.ts";
import type { QualityFlag } from "./quality.ts";

export type NodeDoc = {
  _id: string; // node ID derived from the device public key
  publicKey: string;
  /** Run by the open node simulator (scripts/simulator), not a physical board. Badged; earns off-chain only, never claimable. */
  simulated?: boolean;
  owner: string; // lowercase wallet address
  board: "esp32" | "esp32-s3";
  chip: string;
  firmware: string;
  sensors: { sensor: SensorName; pin: number }[];
  country: string | null;
  countryCode: string | null;
  city: string | null;
  /** City-level coordinates from IP lookup, rounded to 0.1° (~11 km). */
  lat: number | null;
  lon: number | null;
  createdAt: Date;
  updatedAt: Date;
  lastSeenAt: Date | null;
  /** Measurement time of the latest upload (differs from lastSeenAt for buffered uploads). */
  lastMeasuredAt?: Date | null;
  bootId?: string;
  lastSeq?: number;
  rssi?: number;
  /** Per-GPIO quality history and air baseline/event state. */
  channels?: Record<string, ChannelState & { last?: number; run?: number }>;
  /** Latest air signal per sensor: score 0–100 relative to this node's baseline. */
  air?: Record<string, { score: number; ratio: number }>;
  totalUploads?: number;
  validUploads?: number;
  rewardUnits?: number;
  /** Owner-chosen name (unique, see node-identity.ts) and avatar; automatic ones are used when unset. */
  name?: string | null;
  nameLower?: string;
  avatar?: string;
  /** What the owner joined for: continuous environment data, sample sessions, or both (default environment). */
  purpose?: "environment" | "samples" | "both";
  /** Latest passing blank and ethanol reference sessions: per-sensor peaks used by the sample gates. */
  calibration?: {
    blank?: { sessionId: string; at: Date; peaks: Partial<Record<SensorName, number>> };
    reference?: { sessionId: string; at: Date; peaks: Partial<Record<SensorName, number>> };
  };
  /** The two signatures of the latest claim (device over the challenge, wallet over the ownership text). Public by nature; relayed to NodeRegistry. */
  claim?: { challenge: string; deviceSignature: string; ownerSignature: string; owner: string; at: Date };
  /** NodeRegistry state on the active chain: registration relayed from `claim`. */
  onChain?: OnChainState;
  /** Increments with every completed transfer; signed in transfer messages (matches the contract). */
  transferNonce?: number;
  ownerHistory?: { owner: string; since: Date; via: "join" | "transfer" }[];
  /** Camera verification: the latest request's state, and when an operator approved it (blue tick). */
  verification?: { status: "pending" | "approved" | "rejected"; submittedAt: Date; reviewedAt?: Date | null; note?: string | null };
  verifiedAt?: Date | null;
  /** Set by admins: suspended nodes upload but earn nothing; revoked nodes are refused and hidden. */
  status?: "active" | "suspended" | "revoked";
  adminNote?: string;
  /** The most recent boots seen (newest last, capped), to spot restart loops. */
  boots?: { at: Date; reason: string | null }[];
};

export type WalletDoc = {
  _id: string; // lowercase address
  /** Set by admins: banned wallets can't claim nodes or earn rewards. */
  banned?: boolean;
  /** Owns only simulated nodes (scripts/simulator); kept off the leaderboard. */
  simulated?: boolean;
  rewardUnits: number;
  validUploads: number;
  firstSeenAt: Date;
  updatedAt: Date;
};

/** One published reward root (cumulative Merkle claims) for a RewardDistributor. */
export type RewardEpochDoc = {
  _id: string; // `${distributor}:${number}`
  distributor: string;
  chainId: number;
  number: number;
  root: string;
  /** Wei amounts as decimal strings (they exceed 2^53). */
  total: string;
  entries: { account: string; cumulative: string }[];
  dataHash: string;
  createdAt: Date;
  status: "built" | "submitted" | "confirmed" | "failed";
  txHash: string | null;
  blockNumber: number | null;
  activatesAt: Date | null;
  error: string | null;
  attempts: number;
};

export type RewardDayDoc = { _id: string; nodeId: string; owner: string; day: string; units: number; validUploads: number };

export type EventDoc = {
  _id?: ObjectId;
  nodeId: string;
  owner: string;
  sensor: SensorName;
  gpio: number;
  startedAt: Date;
  endedAt: Date;
  durationS: number;
  peakRatio: number;
  meanRatio: number;
  features: number[];
  prediction: { label: string; confidence: number; examples: number } | null;
  label: { name: string; at: Date } | null;
  city: string | null;
  country: string | null;
};

export type AnchorDoc = {
  _id?: ObjectId;
  root: string;
  uploads: number;
  firstTs: Date;
  lastTs: Date;
  createdAt: Date;
  /** sealed → submitted (tx sent) → confirmed (in a block). awaiting-key/failed are retried. */
  status: "submitted" | "confirmed" | "awaiting-key" | "failed";
  /** What the transaction commits to: a batch of uploads (default), one day's open dataset, or an AI module version. */
  kind?: "uploads" | "dataset" | "model";
  /** For kind "model": the module and the SHA-256 fingerprint of its method and parameters (also in `root`). */
  model?: { id: string; version: string; fingerprint: string };
  dataset?: { day: string; sha256: string; rows: number; bytes: number; cid?: string | null };
  /** Chain the root was (or will be) written to; set when the transaction is sent. */
  chainId?: number;
  txHash: string | null;
  from?: string | null;
  submittedAt?: Date | null;
  blockNumber?: number | null;
  blockTime?: Date | null;
  attempts?: number;
  error: string | null;
};

export type OnChainState = {
  registry: string;
  chainId: number;
  status: "queued" | "submitted" | "confirmed" | "failed";
  txHash: string | null;
  blockNumber: number | null;
  error: string | null;
  attempts: number;
  at: Date;
};

/** A node offered by its owner to another wallet; completed when the recipient signs acceptance. */
export type TransferDoc = {
  _id?: ObjectId;
  nodeId: string;
  from: string;
  to: string;
  nonce: number;
  offerSignature: string;
  acceptSignature: string | null;
  status: "offered" | "accepted" | "cancelled";
  createdAt: Date;
  expiresAt: Date;
  acceptedAt: Date | null;
  onChain: OnChainState | null;
};

/** One guided sample recording (see app/lib/sessions.ts). Recordings are open data; the code is not. */
export type SessionDoc = {
  _id?: ObjectId;
  nodeId: string;
  owner: string;
  kind: "sample" | "blank" | "reference";
  label: string;
  labelName: string;
  variant: string | null;
  notes: string | null;
  code: string;
  protocol: { baselineS: number; exposureS: number; recoveryS: number; intervalMs: number };
  status: "waiting" | "running" | "unverified" | "calibrated" | "rejected" | "expired" | "failed";
  createdAt: Date;
  expiresAt: Date;
  startedAt: Date | null;
  startReceivedAt: Date | null;
  finishedAt: Date | null;
  bootId: string | null;
  firmware: string | null;
  uptimeAtStartMs: number | null;
  uptimeAtEndMs: number | null;
  channels: { sensor: SensorName; gpio: number; raw: number[]; mv: number[] }[];
  result: import("./sessions.ts").SessionResult | null;
  dataHash: string | null;
  city: string | null;
  country: string | null;
  countryCode: string | null;
  failure: string | null;
};

/** One UTC day of readings published as a CSV whose SHA-256 is committed on-chain. */
export type DatasetDoc = { _id: string; sha256: string; rows: number; bytes: number; createdAt: Date; anchorId: ObjectId | null; cid?: string | null; pinError?: string | null };

export type ActivityDoc = {
  ts: Date;
  kind: "joined" | "upload" | "event" | "label" | "anchor";
  nodeId: string | null;
  text: string;
  ref: string | null;
};

export type ReadingDoc = {
  nodeId: string;
  ts: Date;
  sensor: SensorName;
  gpio: number;
  adcRaw: number;
  adcPinMv: number;
  /** SHA-256 of the exact signed upload, ready to anchor on-chain in batches. */
  uploadHash: string;
  flag: QualityFlag;
  anchorId?: ObjectId;
};

/**
 * One row per accepted upload; the _id (hash of the signed body) makes replays impossible.
 * The summary fields are filled once the upload is processed (older rows only have _id/nodeId/ts).
 */
export type UploadDoc = {
  _id: string;
  nodeId: string;
  /** When the readings were taken; receivedAt is when the server got them (later for buffered uploads). */
  ts: Date;
  receivedAt?: Date;
  /** Which boot of the board sent it, and how long the board had been on; for the run history. */
  bootId?: string;
  uptimeMs?: number;
  /** Set on the first upload of a new boot. */
  resetReason?: string | null;
  processedAt?: Date;
  /** Sent by a simulated node, so lists can show or hide simulated data. */
  simulated?: boolean;
  readings?: { sensor: SensorName; gpio: number; adcRaw: number }[];
  flags?: QualityFlag[];
  valid?: boolean;
  reward?: number;
  firmware?: string;
  city?: string | null;
  country?: string | null;
  countryCode?: string | null;
};

/** One camera verification request. Photos are private: only operators see them. */
export type VerificationDoc = {
  _id?: ObjectId;
  nodeId: string;
  owner: string;
  status: "pending" | "approved" | "rejected";
  submittedAt: Date;
  issuedAt: Date;
  signature: string;
  qr: { text: string; method: "barcode-detector" | "jsqr" };
  photos: { kind: "device" | "placement"; mime: "image/jpeg"; bytes: number; sha256: string; data: Binary }[];
  reviewedAt: Date | null;
  reviewedBy: string | null;
  note: string | null;
};

/** A blog post, written in the admin console (roint-admin-dashboard /admin/blog). Body is Markdown. */
export type PostDoc = {
  _id: ObjectId;
  slug: string;
  title: string;
  /** Summary for cards, search results, and social previews (≤ 200 characters). */
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  cover: string | null;
  coverAlt: string | null;
  author: { name: string; role: string | null };
  /** Shown when publishedAt ≤ now; a future date schedules the post. */
  status: "draft" | "published";
  featured: boolean;
  seoTitle: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: string;
  revision: number;
};

export type ChallengeDoc = { _id: string; createdAt: Date; expiresAt: Date; usedAt: Date | null };

let client: MongoClient | null = null;
let ready: Promise<Db> | null = null;

/** Shared connection to the network database, with indexes created once per process. */
export function networkDb(): Promise<Db> {
  ready ??= (async () => {
    client = new MongoClient(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017", {
      serverSelectionTimeoutMS: 4000,
    });
    await client.connect();
    const db = client.db(process.env.MONGODB_NETWORK_DATABASE ?? "roint_network");
    await Promise.all([
      db.collection<ReadingDoc>("readings").createIndex({ nodeId: 1, ts: -1 }),
      db.collection<ReadingDoc>("readings").createIndex({ ts: -1 }),
      db.collection<NodeDoc>("nodes").createIndex({ owner: 1 }),
      // Chosen names are unique network-wide; nodes without one don't take part.
      db.collection<NodeDoc>("nodes").createIndex({ nameLower: 1 }, { unique: true, partialFilterExpression: { nameLower: { $type: "string" } } }),
      db.collection<ChallengeDoc>("challenges").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection<ReadingDoc>("readings").createIndex({ anchorId: 1, ts: 1 }),
      db.collection<WalletDoc>("wallets").createIndex({ rewardUnits: -1 }),
      db.collection<EventDoc>("events").createIndex({ nodeId: 1, endedAt: -1 }),
      db.collection<EventDoc>("events").createIndex({ "label.name": 1 }),
      db.collection<AnchorDoc>("anchors").createIndex({ createdAt: -1 }),
      db.collection<AnchorDoc>("anchors").createIndex({ status: 1, createdAt: 1 }),
      db.collection<ActivityDoc>("activity").createIndex({ ts: -1 }),
      db.collection<VerificationDoc>("verifications").createIndex({ nodeId: 1, submittedAt: -1 }),
      db.collection<TransferDoc>("transfers").createIndex({ nodeId: 1, createdAt: -1 }),
      db.collection<SessionDoc>("sessions").createIndex({ nodeId: 1, createdAt: -1 }),
      db.collection<SessionDoc>("sessions").createIndex({ status: 1, createdAt: -1 }),
      db.collection<SessionDoc>("sessions").createIndex({ owner: 1, createdAt: -1 }),
      db.collection<TransferDoc>("transfers").createIndex({ to: 1, status: 1 }),
      db.collection<VerificationDoc>("verifications").createIndex({ status: 1, submittedAt: 1 }),
      db.collection<ActivityDoc>("activity").createIndex({ ts: 1 }, { expireAfterSeconds: 7 * 24 * 3600 }),
      db.collection<UploadDoc>("uploads").createIndex({ processedAt: 1 }),
      db.collection<UploadDoc>("uploads").createIndex({ nodeId: 1, ts: -1 }),
      db.collection<ReadingDoc>("readings").createIndex({ uploadHash: 1 }),
      db.collection<PostDoc>("posts").createIndex({ slug: 1 }, { unique: true }),
      db.collection<PostDoc>("posts").createIndex({ status: 1, publishedAt: -1 }),
    ]);
    return db;
  })().catch((error: unknown) => {
    ready = null;
    throw error;
  });
  return ready;
}

/** A node counts as online if it uploaded within this window. */
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;
