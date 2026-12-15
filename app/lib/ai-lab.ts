import "server-only";

// Everything the /intelligence research page shows, read from the network database in one pass: the module
// registry with on-chain fingerprints, the labelled data behind the models, the sample library,
// unusual air right now, and progress toward the research milestones. Real nodes only.

import type { Db } from "mongodb";
import { networkAnomalies, nodeMeta } from "@/app/lib/anomaly-server";
import { MIN_EXAMPLES } from "@/app/lib/knn";
import { listModels } from "@/app/lib/models";
import type { AnchorDoc, EventDoc, NodeDoc, SessionDoc } from "@/app/lib/network-db";
import { SAMPLE_LABELS } from "@/app/lib/sessions";
import { modelReport } from "@/app/lib/smell-model";

/** Phase 1 exit criteria from the roadmap: the data a first honest smell model needs. */
export const MILESTONES = { nodes: 25, labelledEvents: 500, sampleSessions: 300, librarySmells: 10, nodesPerSmell: 5 } as const;

/** A module metric by key (the page names and formats it): ratios 0–1, counts, or null. */
export type LabMetric = { key: "recall" | "precision" | "falseAlarms" | "episodes" | "labels" | "accuracy"; value: number | null };

export type LabModule = {
  id: string;
  name: string;
  version: string;
  task: string;
  status: string;
  metrics: LabMetric[];
  limitations: string | null;
  commitment: { txHash: string | null; blockNumber: number | null; status: string } | null;
};

function moduleMetrics(model: Record<string, unknown>): LabMetric[] {
  const metrics = (model.metrics ?? {}) as Record<string, unknown>;
  const benchmark = metrics.benchmark as Record<string, number> | undefined;
  if (benchmark) {
    return [
      { key: "recall", value: benchmark.recallAll ?? null },
      { key: "precision", value: benchmark.precision ?? null },
      { key: "falseAlarms", value: benchmark.falseAlarmsPerSensorDay ?? null },
      { key: "episodes", value: benchmark.episodes ?? null },
    ];
  }
  return [
    { key: "labels", value: typeof metrics.examples === "number" ? metrics.examples : 0 },
    { key: "accuracy", value: typeof metrics.leaveOneOutAccuracy === "number" ? metrics.leaveOneOutAccuracy : null },
  ];
}

export async function aiLab(db: Db) {
  const nodes = db.collection<NodeDoc>("nodes");
  const events = db.collection<EventDoc>("events");
  const sessions = db.collection<SessionDoc>("sessions");
  const realNodeIds = (await nodes.find({ simulated: { $ne: true }, status: { $ne: "revoked" } }, { projection: { _id: 1 } }).toArray()).map((node) => node._id);
  const real = { nodeId: { $in: realNodeIds } };

  const [models, report, anchors, eventCount, labelledCount, sessionStats, librarySmells, recentEvents, anomalyStates, activeNodes] = await Promise.all([
    listModels(db),
    modelReport(db),
    db.collection<AnchorDoc>("anchors").find({ kind: "model" }).toArray(),
    events.countDocuments(real),
    events.countDocuments({ ...real, label: { $ne: null } }),
    sessions.aggregate<{ _id: string; count: number }>([{ $match: { ...real, kind: "sample" } }, { $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
    sessions
      .aggregate<{ _id: string; name: string; sessions: number; nodes: string[] }>([
        { $match: { ...real, kind: "sample", status: { $in: ["unverified", "calibrated"] } } },
        { $group: { _id: "$label", name: { $first: "$labelName" }, sessions: { $sum: 1 }, nodes: { $addToSet: "$nodeId" } } },
        { $sort: { sessions: -1 } },
      ])
      .toArray(),
    events.find({ ...real, $or: [{ label: { $ne: null } }, { prediction: { $ne: null } }] }, { sort: { endedAt: -1 }, limit: 6 }).toArray(),
    networkAnomalies(db),
    nodes.countDocuments({ _id: { $in: realNodeIds }, lastSeenAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
  ]);

  const committed = new Map(anchors.map((anchor) => [anchor.model?.fingerprint, anchor]));
  const modules: LabModule[] = models.map((raw) => {
    const model = raw as Record<string, unknown>;
    const card = (model.card ?? {}) as Record<string, unknown>;
    const anchor = typeof model.fingerprint === "string" ? committed.get(model.fingerprint) : undefined;
    return {
      id: String(model.id),
      name: String(model.name),
      version: String(model.version),
      task: String(model.task),
      status: String(model.status),
      metrics: moduleMetrics(model),
      limitations: typeof card.limitations === "string" ? card.limitations : null,
      commitment: anchor ? { txHash: anchor.txHash, blockNumber: anchor.blockNumber ?? null, status: anchor.status } : null,
    };
  });

  const realStates = anomalyStates.filter((state) => realNodeIds.includes(state.node));
  const unusual = realStates.filter((state) => state.anomalous).sort((a, b) => b.z - a.z).slice(0, 5);
  const meta = await nodeMeta(db, [...new Set([...unusual.map((state) => state.node), ...recentEvents.map((event) => event.nodeId)])]);
  const sessionsByStatus = Object.fromEntries(sessionStats.map((row) => [row._id, row.count]));
  const sampleSessions = (sessionsByStatus.unverified ?? 0) + (sessionsByStatus.calibrated ?? 0);
  const name = (id: string) => meta.get(id)?.name ?? id;

  return {
    nodes: { real: realNodeIds.length, active: activeNodes, judged: new Set(realStates.map((state) => state.node)).size },
    events: { total: eventCount, labelled: labelledCount, minExamples: MIN_EXAMPLES, accuracy: report.accuracy, labels: report.labels },
    sessions: { accepted: sampleSessions, rejected: sessionsByStatus.rejected ?? 0, byStatus: sessionsByStatus },
    library: librarySmells.map((row) => ({ id: row._id, name: row.name ?? row._id, sessions: row.sessions, nodes: row.nodes.length })),
    libraryReady: librarySmells.filter((row) => row.nodes.length >= MILESTONES.nodesPerSmell).length,
    catalogue: SAMPLE_LABELS.length,
    modules,
    unusual: unusual.map((state) => ({ node: state.node, name: name(state.node), sensor: state.sensor, ratio: state.ratio, since: state.since, city: meta.get(state.node)?.city ?? null })),
    recent: recentEvents.map((event) => ({
      id: event._id!.toHexString(),
      node: event.nodeId,
      name: name(event.nodeId),
      sensor: event.sensor,
      peakRatio: event.peakRatio,
      endedAt: event.endedAt.toISOString(),
      label: event.label?.name ?? null,
      prediction: event.prediction,
      city: event.city,
    })),
  };
}

export type AiLab = Awaited<ReturnType<typeof aiLab>>;
