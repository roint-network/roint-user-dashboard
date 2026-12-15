// Reproducible benchmark for the air-anomaly AI module. Synthetic node-days from the open
// simulator's signal model (fixed seeds) give known ground truth: every planted smell episode.
// Writes the metrics into app/lib/model-cards/air-anomaly.json (served in the model card).
//
//   npm run models:benchmark

import { writeFileSync } from "node:fs";
import { ANOMALY_PARAMS, episodes, scoreSeries, type Point } from "../../app/lib/anomaly.ts";
import { planNodeEpisodes } from "../simulator/episodes.ts";
import { between, rawReading, rng, type Sensor } from "../simulator/signal.ts";
import { CITIES } from "../simulator/world.ts";

const NODES = 120;
const DAYS = 2;
const STEP = 60_000;
const WARMUP = 2 * 3_600_000;
const START = Date.UTC(2026, 0, 5);
const TOLERANCE_AFTER = 10 * 60_000;
const STRONG = 1.3;

type Truth = { start: number; end: number; label: string; gain: number; sensor: Sensor; hit: boolean };
const truths: Truth[] = [];
const detections: { start: number; end: number; sensor: Sensor; matched: boolean; node: number }[] = [];
const delays: number[] = [];
let nodeDays = 0;

for (let n = 0; n < NODES; n += 1) {
  const random = rng(n * 7919 + 13);
  const sensors: Sensor[] = n % 3 === 0 ? ["MQ-135", "MQ-3"] : n % 3 === 1 ? ["MQ-135"] : ["MQ-3"];
  const node = { seed: n * 104729 + 7, city: n % CITIES.length, sensors, sensitivity: between(random, [0.6, 1.5]) };
  const end = START + DAYS * 86_400_000;
  const planted = planNodeEpisodes(node, START, end);
  const city = CITIES[node.city]!;
  for (const sensor of sensors) {
    const base = sensor === "MQ-135" ? between(random, [700, 1500]) : between(random, [250, 700]);
    const points: Point[] = [];
    for (let ts = START; ts < end; ts += STEP) {
      const noise = rng(node.seed + Math.floor(ts / 1000) + (sensor === "MQ-3" ? 1 : 0));
      const drift = 0.04 * Math.sin(ts / (9 * 86_400_000) + node.seed);
      points.push({ ts, raw: rawReading({ ms: ts, base, sensor, utcOffset: city.utcOffset, traffic: city.traffic, episodes: planted, drift, noise }), flag: "ok" });
    }
    const found = episodes(scoreSeries(points)).filter((item) => item.start >= START + WARMUP);
    const truth = planted.filter((item) => item.start >= START + WARMUP && item.end < end).map((item) => ({ start: item.start, end: item.end, label: item.label, gain: item.gain[sensor] ?? 1, sensor }));
    for (const item of truth) {
      const hit = found.find((detected) => detected.start <= item.end + TOLERANCE_AFTER && detected.end >= item.start);
      if (hit) delays.push(Math.max(0, hit.start - item.start) / 60_000);
      truths.push({ ...item, hit: Boolean(hit) });
    }
    for (const detected of found) {
      const matched = truth.some((item) => detected.start <= item.end + TOLERANCE_AFTER && detected.end >= item.start - 2 * 60_000);
      detections.push({ start: detected.start, end: detected.end, sensor, matched, node: n });
    }
    nodeDays += (DAYS * 86_400_000 - WARMUP) / 86_400_000;
  }
}

const rate = (items: Truth[]) => (items.length ? Math.round((items.filter((item) => item.hit).length / items.length) * 1000) / 1000 : null);
const strong = truths.filter((item) => item.gain >= STRONG);
const weak = truths.filter((item) => item.gain < STRONG);
const labels = [...new Set(truths.map((item) => item.label))].sort();
const byLabel = Object.fromEntries(labels.map((label) => [label, { episodes: truths.filter((item) => item.label === label).length, recall: rate(truths.filter((item) => item.label === label && item.gain >= STRONG)), recallAll: rate(truths.filter((item) => item.label === label)) }]));
const sortedDelays = [...delays].sort((a, b) => a - b);
const falseAlarms = detections.filter((item) => !item.matched).length;

const card = {
  id: "air-anomaly",
  version: "0.1.0",
  params: ANOMALY_PARAMS,
  benchmark: {
    kind: "synthetic",
    description: "Node-days generated with the open node simulator's signal model (daily rhythm, drift, ±1.5% noise, per-board level and sensitivity) with planted smell episodes as ground truth. Fixed seeds: re-running gives the same numbers.",
    nodes: NODES,
    sensorDays: Math.round(nodeDays * 10) / 10,
    cadenceSeconds: STEP / 1000,
    episodes: truths.length,
    strongThreshold: STRONG,
    recallStrong: rate(strong),
    recallWeak: rate(weak),
    recallAll: rate(truths),
    precision: detections.length ? Math.round(((detections.length - falseAlarms) / detections.length) * 1000) / 1000 : null,
    falseAlarmsPerSensorDay: Math.round((falseAlarms / nodeDays) * 1000) / 1000,
    medianDelayMinutes: sortedDelays.length ? sortedDelays[sortedDelays.length >> 1] : null,
    byLabel,
  },
  generatedAt: new Date().toISOString().slice(0, 10),
};

writeFileSync("app/lib/model-cards/air-anomaly.json", `${JSON.stringify(card, null, 2)}\n`);
const b = card.benchmark;
console.log(`Benchmark: ${b.nodes} nodes, ${b.sensorDays} sensor-days, ${b.episodes} planted episodes (${strong.length} strong ≥${STRONG}×, ${weak.length} weak)`);
console.log(`  recall strong ${b.recallStrong} · weak ${b.recallWeak} · all ${b.recallAll}`);
console.log(`  precision ${b.precision} · false alarms ${b.falseAlarmsPerSensorDay}/sensor-day · median delay ${b.medianDelayMinutes} min`);
for (const [label, value] of Object.entries(byLabel)) console.log(`  ${label.padEnd(24)} ${String(value.episodes).padStart(4)} episodes · recall (strong) ${value.recall} · all ${value.recallAll}`);
