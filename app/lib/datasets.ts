import "server-only";

// Derived formats and data cards for the daily open datasets. The CSV is canonical (its
// SHA-256 is on-chain); Parquet holds exactly the same rows, typed, plus convenience columns.

import { createHash } from "node:crypto";
import type { Db } from "mongodb";
import { parquetWriteBuffer } from "hyparquet-writer";
import { forEachDatasetRow } from "./anchor.ts";
import { DATASET_HEADER } from "./chain-proof.ts";
import type { AnchorDoc, DatasetDoc, NodeDoc } from "./network-db.ts";

export const DATA_LICENCE = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" };

type NodeInfo = { simulated: boolean; city: string | null; countryCode: string | null };

async function nodeInfo(db: Db): Promise<Map<string, NodeInfo>> {
  const nodes = await db.collection<NodeDoc>("nodes").find({}, { projection: { simulated: 1, city: 1, countryCode: 1 } }).toArray();
  return new Map(nodes.map((node) => [node._id, { simulated: Boolean(node.simulated), city: node.city ?? null, countryCode: node.countryCode ?? null }]));
}

/** One published day as Parquet: the CSV's rows (as sealed), typed, with null for missing values. */
export async function datasetParquet(db: Db, dataset: DatasetDoc): Promise<Uint8Array<ArrayBuffer>> {
  const nodes = await nodeInfo(db);
  const cols = { ts: [] as Date[], node: [] as string[], sensor: [] as string[], gpio: [] as number[], raw: [] as number[], mv: [] as (number | null)[], quality: [] as (string | null)[], upload: [] as string[], simulated: [] as boolean[], city: [] as (string | null)[], country: [] as (string | null)[] };
  await forEachDatasetRow(
    db,
    dataset._id,
    (row) => {
      const node = nodes.get(row.nodeId);
      cols.ts.push(row.ts);
      cols.node.push(row.nodeId);
      cols.sensor.push(row.sensor);
      cols.gpio.push(row.gpio);
      cols.raw.push(row.adcRaw);
      cols.mv.push(typeof row.adcPinMv === "number" ? row.adcPinMv : null);
      cols.quality.push(row.flag ?? null);
      cols.upload.push(row.uploadHash);
      cols.simulated.push(node?.simulated ?? false);
      cols.city.push(node?.city ?? null);
      cols.country.push(node?.countryCode ?? null);
    },
    dataset.createdAt,
  );
  const buffer = parquetWriteBuffer({
    columnData: [
      { name: "timestamp_utc", data: cols.ts, type: "TIMESTAMP" },
      { name: "node_id", data: cols.node, type: "STRING" },
      { name: "sensor", data: cols.sensor, type: "STRING" },
      { name: "gpio", data: cols.gpio, type: "INT32" },
      { name: "adc_raw", data: cols.raw, type: "INT32" },
      { name: "adc_pin_mv", data: cols.mv, type: "INT32" },
      { name: "quality", data: cols.quality, type: "STRING" },
      { name: "upload_hash", data: cols.upload, type: "STRING" },
      { name: "simulated", data: cols.simulated, type: "BOOLEAN" },
      { name: "city", data: cols.city, type: "STRING" },
      { name: "country_code", data: cols.country, type: "STRING" },
    ],
    kvMetadata: [
      { key: "roint.day", value: dataset._id },
      { key: "roint.csv_sha256", value: dataset.sha256 },
      { key: "roint.licence", value: DATA_LICENCE.name },
    ],
  });
  return new Uint8Array(buffer);
}

export const COLUMNS = [
  { name: "timestamp_utc", type: "timestamp (UTC, ms)", description: "When the reading was measured (the node's NTP clock; upload time for firmware before 0.3)." },
  { name: "node_id", type: "string", description: "16-hex node ID: the first 8 bytes of SHA-256 of the node's chip public key." },
  { name: "sensor", type: "string", description: "MQ-135 (air quality: ammonia, smoke, benzene-type gases) or MQ-3 (alcohol)." },
  { name: "gpio", type: "int", description: "ESP32 pin the sensor is read on." },
  { name: "adc_raw", type: "int (0–4095)", description: "Raw 12-bit ADC value through the 12 kΩ / 20 kΩ divider. Uncalibrated." },
  { name: "adc_pin_mv", type: "int, nullable", description: "Pin voltage in millivolts (ESP32 calibrated read). Missing in the earliest readings." },
  { name: "quality", type: "string, nullable", description: "ok, warming (first minute after boot), saturated, dead, flatline, or outdated firmware. Missing in the earliest readings." },
  { name: "upload_hash", type: "string", description: "SHA-256 of the signed upload body; its Merkle proof is at /v1/uploads/{hash}." },
  { name: "simulated", type: "boolean", description: "Parquet only: sent by the open node simulator rather than a physical board." },
  { name: "city", type: "string, nullable", description: "Parquet only: the node's city (IP-based for real nodes, stated for simulated ones)." },
  { name: "country_code", type: "string, nullable", description: "Parquet only: ISO 3166-1 alpha-2." },
];

/** A data card for one published day: contents, provenance, licence, and limitations. */
export async function datasetCard(db: Db, dataset: DatasetDoc, origin: string) {
  const nodes = await nodeInfo(db);
  const perNode = new Map<string, number>();
  const sensors = new Map<string, number>();
  const quality = new Map<string, number>();
  await forEachDatasetRow(
    db,
    dataset._id,
    (row) => {
      perNode.set(row.nodeId, (perNode.get(row.nodeId) ?? 0) + 1);
      sensors.set(row.sensor, (sensors.get(row.sensor) ?? 0) + 1);
      quality.set(row.flag ?? "unknown", (quality.get(row.flag ?? "unknown") ?? 0) + 1);
    },
    dataset.createdAt,
  );
  const ids = [...perNode.keys()];
  const simulatedIds = ids.filter((id) => nodes.get(id)?.simulated);
  const simulatedRows = simulatedIds.reduce((sum, id) => sum + (perNode.get(id) ?? 0), 0);
  const anchor = dataset.anchorId ? await db.collection<AnchorDoc>("anchors").findOne({ _id: dataset.anchorId }) : null;
  const countries = new Set(ids.map((id) => nodes.get(id)?.countryCode).filter(Boolean));
  return {
    name: `ROInt open sensor dataset, ${dataset._id}`,
    day: dataset._id,
    description: "Every reading ROInt Nodes reported for one UTC day: raw MQ gas-sensor values signed on the device, checked on arrival, and committed on the Peaq blockchain.",
    licence: DATA_LICENCE,
    citation: `ROInt.network (${dataset._id.slice(0, 4)}). ROInt open sensor dataset, ${dataset._id}. ${origin}/v1/datasets/${dataset._id}. SHA-256 ${dataset.sha256}. Licensed CC BY 4.0.`,
    files: [
      { format: "csv", url: `${origin}/v1/datasets/${dataset._id}`, sha256: dataset.sha256, bytes: dataset.bytes, canonical: true, header: DATASET_HEADER },
      { format: "parquet", url: `${origin}/v1/datasets/${dataset._id}?format=parquet`, canonical: false, note: "Same rows as the CSV, typed, plus simulated, city, and country_code." },
    ],
    contents: {
      rows: dataset.rows,
      nodes: ids.length,
      realNodes: ids.length - simulatedIds.length,
      simulatedNodes: simulatedIds.length,
      simulatedRows,
      countries: countries.size,
      sensors: Object.fromEntries(sensors),
      quality: Object.fromEntries(quality),
    },
    columns: COLUMNS,
    provenance: {
      signedAtSource: "Each upload is signed by the node's P-256 key, which never leaves its chip, and verified by the network on arrival.",
      commitment: anchor ? { payload: anchor.dataset?.cid ? `ROINT-DATASET:v2:${dataset._id}:${dataset.sha256}:${anchor.dataset.cid}` : `ROINT-DATASET:v1:${dataset._id}:${dataset.sha256}`, txHash: anchor.txHash, blockNumber: anchor.blockNumber ?? null, chainId: anchor.chainId ?? null, status: anchor.status } : null,
      ipfs: dataset.cid ?? null,
      sealedAt: dataset.createdAt.toISOString(),
      verify: "sha256 of the CSV must equal `files[0].sha256` and the hash in the commitment transaction's data.",
    },
    limitations: [
      "MQ sensors are qualitative: values are raw and uncalibrated, drift with temperature and humidity, and differ between boards. Compare change over time, not absolute levels.",
      "Readings flagged anything but ok (warming, saturated, dead, flatline, outdated) should usually be excluded.",
      simulatedIds.length ? `${simulatedIds.length} of ${ids.length} nodes (${simulatedRows.toLocaleString()} rows) are simulated (open node simulator), not physical boards. Use the Parquet simulated column, or /v1/nodes?origin=simulated, to separate them.` : "All nodes in this file are physical boards.",
      "Locations are city-level only.",
    ],
  };
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
