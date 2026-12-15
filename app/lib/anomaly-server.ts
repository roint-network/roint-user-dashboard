import "server-only";

// Serving the air-anomaly module on live data. Readings are averaged per minute (the cadence the
// module is benchmarked at) in one aggregation for all nodes, then scored per node and sensor.

import type { Db } from "mongodb";
import { ANOMALY_PARAMS, currentAnomaly, type Point } from "./anomaly.ts";
import type { NodeDoc, ReadingDoc } from "./network-db.ts";

/** Enough history for the 120-minute baseline plus the recent readings being judged. */
const LOOKBACK_MS = (ANOMALY_PARAMS.windowMinutes + 60) * 60_000;
const CACHE_MS = 30_000;

export type AnomalyState = {
  node: string;
  sensor: string;
  anomalous: boolean;
  z: number;
  ratio: number;
  value: number;
  baseline: number;
  since: string | null;
  at: string;
};

async function minuteSeries(db: Db, nodeIds: string[] | null, now: number): Promise<Map<string, Point[]>> {
  const match: Record<string, unknown> = { ts: { $gte: new Date(now - LOOKBACK_MS) }, flag: "ok" };
  if (nodeIds) match.nodeId = { $in: nodeIds };
  const rows = await db
    .collection<ReadingDoc>("readings")
    .aggregate<{ _id: { node: string; sensor: string; minute: Date }; raw: number }>([
      { $match: match },
      { $group: { _id: { node: "$nodeId", sensor: "$sensor", minute: { $dateTrunc: { date: "$ts", unit: "minute" } } }, raw: { $avg: "$adcRaw" } } },
    ])
    .toArray();
  const series = new Map<string, Point[]>();
  for (const row of rows) {
    const key = `${row._id.node}|${row._id.sensor}`;
    const list = series.get(key) ?? [];
    list.push({ ts: row._id.minute.getTime(), raw: row.raw, flag: "ok" });
    series.set(key, list);
  }
  return series;
}

function toState(key: string, points: Point[]): AnomalyState | null {
  const now = currentAnomaly(points);
  if (!now) return null;
  const [node, sensor] = key.split("|") as [string, string];
  const round = (value: number, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;
  return {
    node,
    sensor,
    anomalous: now.anomalous,
    z: round(now.z, 2),
    ratio: round(now.ratio),
    value: Math.round(now.value),
    baseline: Math.round(now.baseline),
    since: now.since ? new Date(now.since).toISOString() : null,
    at: new Date(now.at).toISOString(),
  };
}

let cache: { at: number; states: AnomalyState[] } | null = null;

/** The current state of every node and sensor with recent data (cached 30 s). */
export async function networkAnomalies(db: Db): Promise<AnomalyState[]> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return cache.states;
  const series = await minuteSeries(db, null, now);
  const states = [...series].map(([key, points]) => toState(key, points)).filter((state): state is AnomalyState => state !== null);
  cache = { at: now, states };
  return states;
}

/** The current state of one node (all its sensors, or one). */
export async function nodeAnomaly(db: Db, nodeId: string, sensor?: string): Promise<AnomalyState[]> {
  const series = await minuteSeries(db, [nodeId], Date.now());
  return [...series].filter(([key]) => !sensor || key.endsWith(`|${sensor}`)).map(([key, points]) => toState(key, points)).filter((state): state is AnomalyState => state !== null);
}

/** Node names and places for anomaly lists. */
export async function nodeMeta(db: Db, ids: string[]) {
  const nodes = await db.collection<NodeDoc>("nodes").find({ _id: { $in: ids } }, { projection: { name: 1, avatar: 1, city: 1, country: 1, countryCode: 1, simulated: 1, status: 1 } }).toArray();
  return new Map(nodes.map((node) => [node._id, node]));
}
