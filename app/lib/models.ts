import "server-only";

// The AI module registry behind /v1/models. Each module has a model card (what it does, how it
// was evaluated, its limits), a predict function, and a fingerprint: the SHA-256 of its exact
// method and parameters, which is committed on-chain so anyone can check which model answered.

import type { Db } from "mongodb";
import airAnomalyCard from "./model-cards/air-anomaly.json" with { type: "json" };
import { ANOMALY_PARAMS, currentAnomaly, episodes, scoreSeries, type Point } from "./anomaly.ts";
import { nodeAnomaly } from "./anomaly-server.ts";
import { MIN_EXAMPLES, SMELL_LABELS } from "./knn.ts";
import { AIR_ANOMALY, AIR_ANOMALY_METHOD, fingerprint } from "./model-registry.ts";
import { modelReport, predictSmell } from "./smell-model.ts";

type PredictResult = { ok: true; data: unknown } | { ok: false; status: 400 | 404; message: string };

export type ModelModule = {
  id: string;
  card: (db: Db) => Promise<Record<string, unknown>>;
  predict: (db: Db, body: Record<string, unknown>, options: { minExamples: number }) => Promise<PredictResult>;
};

const smellEvents: ModelModule = {
  id: "smell-events",
  async card(db) {
    const report = await modelReport(db);
    return {
      id: "smell-events",
      name: "Smell event namer",
      version: "0.1.0",
      task: "Classify a smell event (a sustained rise above a node's own baseline) into a smell label.",
      status: report.examples >= MIN_EXAMPLES ? "live" : "learning",
      inputs: [
        { name: "features[0]", description: "ln(peak / baseline) on the event's sensor" },
        { name: "features[1]", description: "ln(mean / baseline) over the event" },
        { name: "features[2]", description: "log10 of the event length in seconds" },
        { name: "features[3]", description: "ln(ratio) on the node's other sensor at the time, 0 for single-sensor nodes" },
      ],
      outputs: [...SMELL_LABELS],
      metrics: { examples: report.examples, leaveOneOutAccuracy: report.accuracy, perLabel: report.labels },
      card: {
        method: "k-nearest neighbours (k = 3), standardized features, majority vote; confidence = share of neighbours agreeing.",
        trainingData: "Every smell event its node's owner has labelled (wallet-signed), including simulated nodes, which are marked in the data.",
        evaluation: "Leave-one-out accuracy over all labelled events. Not yet evaluated across held-out nodes or cities.",
        limitations: "MQ sensors are qualitative and drift with temperature and humidity; labels are owners' judgement; few examples per label.",
        intendedUse: "Suggesting a likely smell for an event so owners can confirm or correct it. Not a measurement of concentration or safety.",
        licence: "Apache-2.0 (code); training data CC BY 4.0",
        minExamples: MIN_EXAMPLES,
      },
      // The training set changes with every label, so this module has no fixed fingerprint yet.
      fingerprint: null,
    };
  },
  async predict(db, body, options) {
    const features = body.features;
    if (!Array.isArray(features) || features.length !== 4 || !features.every((value) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 100)) {
      return { ok: false, status: 400, message: "smell-events takes { \"features\": [4 finite numbers] } (see the model card)." };
    }
    const prediction = await predictSmell(db, features as number[], options.minExamples);
    return { ok: true, data: prediction ? { label: prediction.label, confidence: prediction.confidence, examples: prediction.examples } : null };
  },
};

const airAnomaly: ModelModule = {
  id: "air-anomaly",
  async card() {
    const b = airAnomalyCard.benchmark;
    return {
      id: "air-anomaly",
      name: "Air anomaly detector",
      version: airAnomalyCard.version,
      task: "Tell whether a node's air is unusual right now compared with its own recent air, and since when.",
      status: "live",
      inputs: [
        { name: "node", description: "A node ID: judge its latest readings (optionally one sensor)." },
        { name: "readings", description: "Or your own series: [{ ts, raw }] (ISO time or Unix ms; up to 2,000 points, ideally one per minute)." },
      ],
      outputs: ["anomalous", "z", "ratio", "baseline", "since"],
      metrics: { benchmark: b },
      card: {
        method: AIR_ANOMALY_METHOD,
        params: ANOMALY_PARAMS,
        trainingData: "None: unsupervised. Each board is compared only with its own recent readings.",
        evaluation: `Synthetic benchmark (${b.nodes} nodes, ${b.sensorDays} sensor-days, ${b.episodes} planted smell episodes, fixed seeds; npm run models:benchmark): recall ${b.recallAll}, precision ${b.precision}, ${b.falseAlarmsPerSensorDay} false alarms per sensor-day, median delay ${b.medianDelayMinutes} min. Synthetic noise is cleaner than real sensors: expect lower precision on physical boards until it is measured on labelled real data.`,
        limitations: "Needs about 20 minutes of good readings before it can judge. Detects change, not what the smell is or whether it is harmful. Slow changes over hours (weather, drift) are absorbed into the baseline by design. MQ readings are raw and uncalibrated.",
        intendedUse: "Alerts and maps of unusual air; a trigger for owners to label what happened.",
        licence: "Apache-2.0",
      },
      fingerprint: fingerprint(AIR_ANOMALY),
    };
  },
  async predict(db, body) {
    if (typeof body.node === "string") {
      if (!/^[0-9a-f]{16}$/.test(body.node)) return { ok: false, status: 400, message: "node must be a 16-hex node ID." };
      if (body.sensor !== undefined && body.sensor !== "MQ-135" && body.sensor !== "MQ-3") return { ok: false, status: 400, message: "sensor must be MQ-135 or MQ-3." };
      const states = await nodeAnomaly(db, body.node, body.sensor as string | undefined);
      return { ok: true, data: { node: body.node, sensors: states } };
    }
    if (Array.isArray(body.readings)) {
      if (body.readings.length > 2000) return { ok: false, status: 400, message: "Up to 2,000 readings per call." };
      const points: Point[] = [];
      for (const item of body.readings as Record<string, unknown>[]) {
        const ts = typeof item?.ts === "number" ? item.ts : typeof item?.ts === "string" ? Date.parse(item.ts) : NaN;
        if (!Number.isFinite(ts) || typeof item.raw !== "number" || !(item.raw > 0)) return { ok: false, status: 400, message: "Each reading needs ts (ISO or Unix ms) and a positive raw value." };
        points.push({ ts, raw: item.raw, flag: "ok" });
      }
      const now = currentAnomaly(points);
      const found = episodes(scoreSeries(points)).map((item) => ({ start: new Date(item.start).toISOString(), end: new Date(item.end).toISOString(), peakZ: Math.round(item.peakZ * 100) / 100, peakRatio: Math.round(item.peakRatio * 1000) / 1000 }));
      return {
        ok: true,
        data: {
          now: now ? { anomalous: now.anomalous, z: Math.round(now.z * 100) / 100, ratio: Math.round(now.ratio * 1000) / 1000, baseline: Math.round(now.baseline), since: now.since ? new Date(now.since).toISOString() : null } : null,
          episodes: found,
        },
      };
    }
    return { ok: false, status: 400, message: "air-anomaly takes { \"node\": id, \"sensor\"?: … } or { \"readings\": [{ ts, raw }] }." };
  },
};

export const MODULES: ModelModule[] = [airAnomaly, smellEvents];

export async function listModels(db: Db) {
  return Promise.all(MODULES.map((module) => module.card(db)));
}

export function findModule(id: string): ModelModule | undefined {
  return MODULES.find((module) => module.id === id);
}
