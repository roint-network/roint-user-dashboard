// What ROInt writes on-chain, and the open-data file format whose hash it commits to.
// Pure and dependency-free so anyone can re-implement the checks; unit-tested.

/** Data of the 0-value transaction committing a batch of uploads (the Merkle root of their hashes). */
export function anchorPayload(root: string): string {
  return `ROINT-ANCHOR:v1:${root}`;
}

/** Data of the transaction committing one UTC day's open dataset: SHA-256 of its CSV, plus its IPFS CID when pinned. */
export function datasetPayload(day: string, sha256: string, cid?: string | null): string {
  return cid ? `ROINT-DATASET:v2:${day}:${sha256}:${cid}` : `ROINT-DATASET:v1:${day}:${sha256}`;
}

/** Data of the transaction committing an AI module version: its id, version, and fingerprint. */
export function modelPayload(id: string, version: string, fingerprint: string): string {
  return `ROINT-MODEL:v1:${id}:${version}:${fingerprint}`;
}

export type ParsedPayload =
  | { kind: "anchor"; root: string }
  | { kind: "dataset"; day: string; sha256: string; cid: string | null }
  | { kind: "model"; id: string; version: string; fingerprint: string }
  | null;

/** Reads a transaction's data (hex or text) back into what it commits to. */
export function parsePayload(data: string): ParsedPayload {
  let text = data;
  if (/^0x[0-9a-f]*$/i.test(data)) {
    const hex = data.slice(2);
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    text = new TextDecoder().decode(bytes);
  }
  const anchor = /^ROINT-ANCHOR:v1:([0-9a-f]{64})$/.exec(text);
  if (anchor) return { kind: "anchor", root: anchor[1]! };
  const dataset = /^ROINT-DATASET:v1:(\d{4}-\d{2}-\d{2}):([0-9a-f]{64})$/.exec(text);
  if (dataset) return { kind: "dataset", day: dataset[1]!, sha256: dataset[2]!, cid: null };
  const pinned = /^ROINT-DATASET:v2:(\d{4}-\d{2}-\d{2}):([0-9a-f]{64}):([a-zA-Z0-9]{46,100})$/.exec(text);
  if (pinned) return { kind: "dataset", day: pinned[1]!, sha256: pinned[2]!, cid: pinned[3]! };
  const model = /^ROINT-MODEL:v1:([a-z0-9-]{1,40}):(\d+\.\d+\.\d+):([0-9a-f]{64})$/.exec(text);
  if (model) return { kind: "model", id: model[1]!, version: model[2]!, fingerprint: model[3]! };
  return null;
}

/** The open dataset's columns. The file is these lines, in (time, upload hash, GPIO) order, "\n"-terminated. */
export const DATASET_HEADER = "timestamp_utc,node_id,sensor,gpio,adc_raw,adc_pin_mv,quality,upload_hash";

export function datasetLine(row: { ts: Date; nodeId: string; sensor: string; gpio: number; adcRaw: number; adcPinMv: number; flag: string; uploadHash: string }): string {
  return `${row.ts.toISOString()},${row.nodeId},${row.sensor},${row.gpio},${row.adcRaw},${row.adcPinMv},${row.flag},${row.uploadHash}`;
}

/** Whole UTC days strictly before `now`, from `first` (inclusive), as YYYY-MM-DD. */
export function completedDays(first: Date, now: Date): string[] {
  const days: string[] = [];
  const DAY = 24 * 3600 * 1000;
  const today = Math.floor(now.getTime() / DAY) * DAY;
  for (let at = Math.floor(first.getTime() / DAY) * DAY; at < today; at += DAY) days.push(new Date(at).toISOString().slice(0, 10));
  return days;
}
