import { hiddenNodeIds, visibleNodes } from "@/app/lib/demo-server";
import { nodeIdentity } from "@/app/lib/node-identity";
import {
  networkDb,
  ONLINE_WINDOW_MS,
  type ActivityDoc,
  type AnchorDoc,
  type EventDoc,
  type NodeDoc,
  type ReadingDoc,
  type UploadDoc,
  type WalletDoc,
} from "@/app/lib/network-db";

export type NodeSummary = {
  id: string;
  name: string;
  avatar: string;
  verified: boolean;
  status: "active" | "suspended";
  owner: string;
  city: string | null;
  country: string | null;
  countryCode: string | null;
  lat: number | null;
  lon: number | null;
  sensors: string[];
  air: Record<string, { score: number; ratio: number }>;
  rewardUnits: number;
  validUploads: number;
  lastSeenAt: string | null;
  online: boolean;
  /** Run by the open node simulator, not a physical board. */
  simulated: boolean;
};

export type NetworkStats = {
  nodes: number;
  online: number;
  /** How many of `nodes` are simulated (and of `online`). */
  simulatedNodes: number;
  simulatedOnline: number;
  contributors: number;
  countries: { country: string; countryCode: string; nodes: number }[];
  readings24h: number;
  readingsTotal: number;
  validUploads24h: number;
  /** Valid uploads in 24 h from real nodes only (what the home page shows next to demo nodes). */
  realValidUploads24h: number;
  /** Real wallets only; simulated tROINT is off-chain and can never be claimed. */
  rewardUnitsTotal: number;
  simulatedRewardUnits: number;
  events24h: number;
  anchors: { total: number; latest: { root: string; uploads: number; status: AnchorDoc["status"]; txHash: string | null; createdAt: string } | null };
  /** Uploads per hour, last 24 h (for sparklines and the activity chart). */
  hourly: { t: string; uploads: number; valid: number }[];
  /** Per-minute average raw ADC per sensor over the last hour, across all nodes. */
  series: { sensor: string; points: { t: string; avg: number; nodes: number }[] }[];
  nodeList: NodeSummary[];
  activity: { ts: string; kind: ActivityDoc["kind"]; nodeId: string | null; text: string; ref: string | null }[];
  recentEvents: { id: string; nodeId: string; city: string | null; country: string | null; sensor: string; peakRatio: number; endedAt: string; smell: string | null; confidence: number | null; labelled: boolean }[];
  checkedAt: string;
};

/** Everything the public explorer shows. Aggregates and city-level locations only. */
export async function GET() {
  try {
    const db = await networkDb();
    const nodes = db.collection<NodeDoc>("nodes");
    const readings = db.collection<ReadingDoc>("readings");
    const now = Date.now();
    const onlineSince = new Date(now - ONLINE_WINDOW_MS);
    const dayAgo = new Date(now - 24 * 3600 * 1000);
    const hourAgo = new Date(now - 3600 * 1000);
    // Simulated nodes are left out entirely unless the demo network is on (Admin → Settings).
    const hidden = await hiddenNodeIds(db);
    const byNode = visibleNodes("nodeId", hidden);

    const [allNodes, readings24h, readingsTotal, uploads24h, series, rewardTotal, events24h, anchorCount, latestAnchor, activity, events, realValid24h] =
      await Promise.all([
        nodes.find({ status: { $ne: "revoked" }, ...visibleNodes("_id", hidden) }, { sort: { lastSeenAt: -1, createdAt: -1 }, limit: 2000 }).toArray(),
        readings.countDocuments({ ts: { $gte: dayAgo }, ...byNode }),
        hidden.length ? readings.countDocuments(byNode) : readings.estimatedDocumentCount(),
        readings
          .aggregate<{ _id: Date; uploads: string[]; valid: string[] }>([
            { $match: { ts: { $gte: dayAgo }, ...byNode } },
            {
              $group: {
                _id: { $dateTrunc: { date: "$ts", unit: "hour" } },
                uploads: { $addToSet: "$uploadHash" },
                valid: { $addToSet: { $cond: [{ $eq: ["$flag", "ok"] }, "$uploadHash", "$$REMOVE"] } },
              },
            },
            { $sort: { _id: 1 } },
          ])
          .toArray(),
        readings
          .aggregate<{ _id: { sensor: string; minute: Date }; avg: number; nodes: string[] }>([
            { $match: { ts: { $gte: hourAgo }, flag: { $in: ["ok", "warming"] }, ...byNode } },
            { $group: { _id: { sensor: "$sensor", minute: { $dateTrunc: { date: "$ts", unit: "minute" } } }, avg: { $avg: "$adcRaw" }, nodes: { $addToSet: "$nodeId" } } },
            { $sort: { "_id.minute": 1 } },
          ])
          .toArray(),
        db.collection<WalletDoc>("wallets").aggregate<{ _id: boolean; total: number }>([{ $group: { _id: { $eq: ["$simulated", true] }, total: { $sum: "$rewardUnits" } } }]).toArray(),
        db.collection<EventDoc>("events").countDocuments({ endedAt: { $gte: dayAgo }, ...byNode }),
        db.collection<AnchorDoc>("anchors").estimatedDocumentCount(),
        db.collection<AnchorDoc>("anchors").findOne({}, { sort: { createdAt: -1 } }),
        db.collection<ActivityDoc>("activity").find(byNode, { sort: { ts: -1 }, limit: 25 }).toArray(),
        db.collection<EventDoc>("events").find(byNode, { sort: { endedAt: -1 }, limit: 5 }).toArray(),
        db.collection<UploadDoc>("uploads").countDocuments({ ts: { $gte: dayAgo }, valid: true, simulated: { $ne: true } }),
      ]);

    const hourly = uploads24h.map((row) => ({ t: row._id.toISOString(), uploads: row.uploads.length, valid: row.valid.length }));
    const bySensor = new Map<string, NetworkStats["series"][number]["points"]>();
    for (const row of series) {
      const points = bySensor.get(row._id.sensor) ?? [];
      points.push({ t: row._id.minute.toISOString(), avg: Math.round(row.avg), nodes: row.nodes.length });
      bySensor.set(row._id.sensor, points);
    }
    const countries = new Map<string, { country: string; countryCode: string; nodes: number }>();
    for (const node of allNodes) {
      if (!node.country || !node.countryCode) continue;
      const entry = countries.get(node.countryCode) ?? { country: node.country, countryCode: node.countryCode, nodes: 0 };
      entry.nodes += 1;
      countries.set(node.countryCode, entry);
    }

    const stats: NetworkStats = {
      nodes: allNodes.length,
      online: allNodes.filter((node) => node.lastSeenAt && node.lastSeenAt >= onlineSince).length,
      simulatedNodes: allNodes.filter((node) => node.simulated).length,
      simulatedOnline: allNodes.filter((node) => node.simulated && node.lastSeenAt && node.lastSeenAt >= onlineSince).length,
      contributors: new Set(allNodes.map((node) => node.owner)).size,
      countries: [...countries.values()].sort((a, b) => b.nodes - a.nodes),
      readings24h,
      readingsTotal,
      validUploads24h: hourly.reduce((sum, row) => sum + row.valid, 0),
      realValidUploads24h: realValid24h,
      rewardUnitsTotal: rewardTotal.find((row) => !row._id)?.total ?? 0,
      simulatedRewardUnits: hidden.length ? 0 : rewardTotal.find((row) => row._id)?.total ?? 0,
      events24h,
      anchors: {
        total: anchorCount,
        latest: latestAnchor
          ? { root: latestAnchor.root, uploads: latestAnchor.uploads, status: latestAnchor.status, txHash: latestAnchor.txHash, createdAt: latestAnchor.createdAt.toISOString() }
          : null,
      },
      hourly,
      // Fixed order so each sensor keeps its color and legend position.
      series: [...bySensor]
        .sort(([a], [b]) => (a === "MQ-135" ? -1 : b === "MQ-135" ? 1 : a.localeCompare(b)))
        .map(([sensor, points]) => ({ sensor, points })),
      nodeList: allNodes.map((node) => ({
        id: node._id,
        ...nodeIdentity({ id: node._id, name: node.name, avatar: node.avatar, verifiedAt: node.verifiedAt }),
        status: node.status === "suspended" ? "suspended" : "active",
        owner: node.owner,
        city: node.city,
        country: node.country,
        countryCode: node.countryCode,
        lat: node.lat ?? null,
        lon: node.lon ?? null,
        sensors: node.sensors.map((item) => item.sensor),
        air: node.air ?? {},
        rewardUnits: node.rewardUnits ?? 0,
        validUploads: node.validUploads ?? 0,
        lastSeenAt: node.lastSeenAt?.toISOString() ?? null,
        online: Boolean(node.lastSeenAt && node.lastSeenAt >= onlineSince),
        simulated: Boolean(node.simulated),
      })),
      activity: activity.map((item) => ({ ts: item.ts.toISOString(), kind: item.kind, nodeId: item.nodeId, text: item.text, ref: item.ref })),
      recentEvents: events.map((event) => ({
        id: event._id!.toHexString(),
        nodeId: event.nodeId,
        city: event.city,
        country: event.country,
        sensor: event.sensor,
        peakRatio: event.peakRatio,
        endedAt: event.endedAt.toISOString(),
        smell: event.label?.name ?? event.prediction?.label ?? null,
        confidence: event.label ? 1 : event.prediction?.confidence ?? null,
        labelled: Boolean(event.label),
      })),
      checkedAt: new Date().toISOString(),
    };
    return Response.json(stats, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not read network stats.", error);
    return Response.json({ error: "Network stats are unavailable." }, { status: 503 });
  }
}
