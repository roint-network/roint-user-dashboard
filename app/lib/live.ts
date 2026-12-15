// Shapes sent over the live stream (/api/network/stream) and helpers to chart them.
// No server-only imports, so the browser and the unit tests share this file.

import type { QualityFlag } from "./quality.ts";

export type LiveUpload = {
  hash: string;
  ts: string;
  nodeId: string;
  /** The node's display name and avatar (chosen or automatic). */
  nodeName: string;
  nodeAvatar: string;
  nodeVerified: boolean;
  nodeSimulated: boolean;
  city: string | null;
  country: string | null;
  countryCode: string | null;
  readings: { sensor: string; gpio: number; adcRaw: number }[];
  flags: QualityFlag[];
  valid: boolean;
  /** Micro-tROINT earned, or null for uploads recorded before rewards were stored per upload. */
  reward: number | null;
  /** Merkle batch status: sealed into a batch yet or still pending. */
  sealed: boolean;
};

export type LiveActivity = { ts: string; kind: "joined" | "event" | "label" | "anchor"; nodeId: string | null; text: string; ref: string | null };

export type LiveAnchor = {
  id: string;
  root: string;
  uploads: number;
  firstTs: string;
  lastTs: string;
  createdAt: string;
  status: "submitted" | "confirmed" | "awaiting-key" | "failed";
  kind: "uploads" | "dataset" | "model";
  dataset: { day: string; sha256: string; rows: number; bytes: number; cid?: string | null } | null;
  model: { id: string; version: string; fingerprint: string } | null;
  chainId: number | null;
  txHash: string | null;
  from: string | null;
  blockNumber: number | null;
  blockTime: string | null;
  error: string | null;
};

export type LiveMessage =
  | { type: "upload"; data: LiveUpload }
  | { type: "activity"; data: LiveActivity }
  | { type: "anchor"; data: LiveAnchor };

export type Bucket = { t: string; valid: number; flagged: number; sensors: Record<string, { sum: number; n: number }> };

/**
 * Groups uploads into fixed time buckets ending at `now`, oldest first, so a live chart
 * keeps the same width as time moves on. Empty buckets are kept (they are real gaps).
 */
export function bucketUploads(uploads: Pick<LiveUpload, "ts" | "valid" | "readings">[], now: number, bucketMs: number, count: number): Bucket[] {
  const end = Math.floor(now / bucketMs) * bucketMs + bucketMs;
  const start = end - bucketMs * count;
  const buckets: Bucket[] = Array.from({ length: count }, (_, index) => ({
    t: new Date(start + index * bucketMs).toISOString(),
    valid: 0,
    flagged: 0,
    sensors: {},
  }));
  for (const upload of uploads) {
    const at = new Date(upload.ts).getTime();
    if (at < start || at >= end) continue;
    const bucket = buckets[Math.floor((at - start) / bucketMs)]!;
    if (upload.valid) bucket.valid += 1;
    else bucket.flagged += 1;
    for (const reading of upload.readings) {
      const entry = (bucket.sensors[reading.sensor] ??= { sum: 0, n: 0 });
      entry.sum += reading.adcRaw;
      entry.n += 1;
    }
  }
  return buckets;
}

/** Adds newly streamed items to a newest-first list without duplicates, capped at `max`. */
export function mergeNewest<T>(list: T[], incoming: T[], key: (item: T) => string, max: number): T[] {
  const seen = new Set(list.map(key));
  const fresh = incoming.filter((item) => !seen.has(key(item)));
  if (fresh.length === 0) return list;
  return [...fresh.reverse(), ...list].slice(0, max);
}
