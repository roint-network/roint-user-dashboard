import { connection } from "next/server";
import { recentRestarts } from "@/app/lib/sessions";
import { isAddress } from "viem";
import { compareFirmware } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";
import {
  networkDb,
  ONLINE_WINDOW_MS,
  type ActivityDoc,
  type EventDoc,
  type NodeDoc,
  type RewardDayDoc,
  type TransferDoc,
  type UploadDoc,
  type WalletDoc,
} from "@/app/lib/network-db";
import { nodeIdentity } from "@/app/lib/node-identity";
import { achievementsFor, streakDays, type Achievement } from "@/app/lib/profile";
import { tierFor, utcDay } from "@/app/lib/rewards";

const DAY = 24 * 3600 * 1000;
/** Firmware uploads every 10 s, so a fully healthy node covers every minute of the day. */
const MINUTES_PER_DAY = 1440;

export type ProfileNode = {
  id: string;
  name: string;
  /** True when the owner chose the name (otherwise it is the automatic one). */
  custom: boolean;
  avatar: string;
  /** Approved camera verification (blue tick), and the state of the latest request. */
  verified: boolean;
  verification: "none" | "pending" | "approved" | "rejected";
  purpose: "environment" | "samples" | "both";
  calibrated: { blank: boolean; reference: boolean };
  board: string;
  firmware: string;
  firmwareOutdated: boolean;
  sensors: { sensor: string; pin: number }[];
  city: string | null;
  country: string | null;
  countryCode: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  online: boolean;
  status: "active" | "suspended";
  air: Record<string, { score: number; ratio: number }>;
  rssi: number | null;
  rewardUnits: number;
  earnedToday: number;
  validUploads: number;
  totalUploads: number;
  uploads24h: number;
  valid24h: number;
  /** Share of the last 24 h's minutes with at least one upload (0–1). */
  uptime24h: number;
  restarts24h: number;
  /** Restarts in the last 5 minutes: 2 or more means it can't record a sample session now. */
  restartsRecent: number;
  lastResetReason: string | null;
  /** Per-minute average raw reading over the last hour, first sensor. */
  spark: number[];
};

export type Profile = {
  address: string;
  banned: boolean;
  memberSince: string | null;
  rewardUnits: number;
  validUploads: number;
  rank: number | null;
  rankedWallets: number;
  /** tROINT units the wallet ranked just above has more than this one, or null at #1. */
  gapToNext: number | null;
  tier: ReturnType<typeof tierFor>;
  streak: number;
  earnings: { today: number; last7: number; last30: number; days: { day: string; units: number; validUploads: number }[] };
  nodes: ProfileNode[];
  ai: { events: number; labelled: number; toLabel: { id: string; nodeId: string; sensor: string; endedAt: string; guess: string | null }[] };
  activity: { ts: string; kind: ActivityDoc["kind"]; nodeId: string | null; text: string; ref: string | null }[];
  achievements: Achievement[];
  rules: { rewardPerUpload: number; dailyCapPerNode: number; rewardsEnabled: boolean; minFirmware: string };
  /** Nodes other owners offered to this wallet, waiting for its acceptance. */
  incoming: { nodeId: string; name: string; avatar: string; from: string; expiresAt: string }[];
};

/** Everything a contributor's profile shows, computed from the public network data. */
export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  await connection();
  const { address } = await context.params;
  if (!isAddress(address)) return Response.json({ error: "Invalid wallet address." }, { status: 400 });
  const owner = address.toLowerCase();
  try {
    const db = await networkDb();
    const settings = await getSettings();
    const now = Date.now();
    const today = utcDay(new Date(now));
    const since30 = utcDay(new Date(now - 29 * DAY));
    const wallets = db.collection<WalletDoc>("wallets");

    const [wallet, nodeDocs, days] = await Promise.all([
      wallets.findOne({ _id: owner }),
      db.collection<NodeDoc>("nodes").find({ owner, status: { $ne: "revoked" } }, { sort: { createdAt: 1 } }).toArray(),
      db
        .collection<RewardDayDoc>("reward_days")
        .aggregate<{ _id: string; units: number; validUploads: number }>([
          { $match: { owner, day: { $gte: since30 } } },
          { $group: { _id: "$day", units: { $sum: "$units" }, validUploads: { $sum: "$validUploads" } } },
        ])
        .toArray(),
    ]);
    const ids = nodeDocs.map((node) => node._id);
    const units = wallet?.rewardUnits ?? 0;
    const ranked = !wallet?.banned && units > 0;
    // Ranks compare like with like: real wallets among real ones, simulated among simulated.
    const cohort = wallet?.simulated ? true : { $ne: true };

    const offers = await db.collection<TransferDoc>("transfers").find({ to: owner, status: "offered", expiresAt: { $gt: new Date(now) } }).toArray();
    const offered = offers.length ? await db.collection<NodeDoc>("nodes").find({ _id: { $in: offers.map((offer) => offer.nodeId) } }, { projection: { name: 1, avatar: 1, verifiedAt: 1 } }).toArray() : [];
    const [above, rankedWallets, nextAbove, perNode, todayByNode, spark, events, toLabel, activity, allDays] = await Promise.all([
      ranked ? wallets.countDocuments({ rewardUnits: { $gt: units }, banned: { $ne: true }, simulated: cohort }) : Promise.resolve(0),
      wallets.countDocuments({ rewardUnits: { $gt: 0 }, banned: { $ne: true }, simulated: cohort }),
      ranked ? wallets.findOne({ rewardUnits: { $gt: units }, banned: { $ne: true }, simulated: cohort }, { sort: { rewardUnits: 1 } }) : Promise.resolve(null),
      db
        .collection<UploadDoc>("uploads")
        .aggregate<{ _id: string; uploads: number; valid: number; minutes: Date[] }>([
          { $match: { nodeId: { $in: ids }, ts: { $gte: new Date(now - DAY) } } },
          {
            $group: {
              _id: "$nodeId",
              uploads: { $sum: 1 },
              valid: { $sum: { $cond: [{ $eq: ["$valid", true] }, 1, 0] } },
              minutes: { $addToSet: { $dateTrunc: { date: "$ts", unit: "minute" } } },
            },
          },
        ])
        .toArray(),
      db.collection<RewardDayDoc>("reward_days").find({ nodeId: { $in: ids }, day: today }).toArray(),
      db
        .collection("readings")
        .aggregate<{ _id: { node: string; minute: Date }; avg: number }>([
          { $match: { nodeId: { $in: ids }, ts: { $gte: new Date(now - 3600 * 1000) } } },
          { $group: { _id: { node: "$nodeId", minute: { $dateTrunc: { date: "$ts", unit: "minute" } } }, avg: { $avg: "$adcRaw" } } },
          { $sort: { "_id.minute": 1 } },
        ])
        .toArray(),
      db
        .collection<EventDoc>("events")
        .aggregate<{ _id: null; total: number; labelled: number; firstLabel: Date | null }>([
          { $match: { nodeId: { $in: ids } } },
          { $group: { _id: null, total: { $sum: 1 }, labelled: { $sum: { $cond: [{ $ne: ["$label", null] }, 1, 0] } }, firstLabel: { $min: "$label.at" } } },
        ])
        .toArray(),
      db.collection<EventDoc>("events").find({ nodeId: { $in: ids }, label: null }, { sort: { endedAt: -1 }, limit: 5 }).toArray(),
      db.collection<ActivityDoc>("activity").find({ nodeId: { $in: ids } }, { sort: { ts: -1 }, limit: 40 }).toArray(),
      db.collection<RewardDayDoc>("reward_days").distinct("day", { owner, validUploads: { $gt: 0 } }),
    ]);

    const stats = new Map(perNode.map((row) => [row._id, row]));
    const earnedToday = new Map(todayByNode.map((row) => [row.nodeId, row.units]));
    const sparks = new Map<string, number[]>();
    for (const row of spark) sparks.set(row._id.node, [...(sparks.get(row._id.node) ?? []), Math.round(row.avg)]);
    const onlineSince = now - ONLINE_WINDOW_MS;

    const nodes: ProfileNode[] = nodeDocs.map((node) => {
      const day = stats.get(node._id);
      return {
        id: node._id,
        ...nodeIdentity({ id: node._id, name: node.name, avatar: node.avatar, verifiedAt: node.verifiedAt }),
        verification: node.verifiedAt ? "approved" : node.verification?.status ?? "none",
        purpose: node.purpose ?? "environment",
        calibrated: { blank: Boolean(node.calibration?.blank), reference: Boolean(node.calibration?.reference) },
        board: node.board,
        firmware: node.firmware,
        firmwareOutdated: compareFirmware(node.firmware, settings.minFirmware) < 0,
        sensors: node.sensors,
        city: node.city,
        country: node.country,
        countryCode: node.countryCode,
        createdAt: node.createdAt.toISOString(),
        lastSeenAt: node.lastSeenAt?.toISOString() ?? null,
        online: Boolean(node.lastSeenAt && node.lastSeenAt.getTime() >= onlineSince),
        status: node.status === "suspended" ? "suspended" : "active",
        air: node.air ?? {},
        rssi: node.rssi ?? null,
        rewardUnits: node.rewardUnits ?? 0,
        earnedToday: earnedToday.get(node._id) ?? 0,
        validUploads: node.validUploads ?? 0,
        totalUploads: node.totalUploads ?? 0,
        uploads24h: day?.uploads ?? 0,
        valid24h: day?.valid ?? 0,
        uptime24h: Math.min(1, (day?.minutes.length ?? 0) / MINUTES_PER_DAY),
        restarts24h: (node.boots ?? []).filter((boot) => now - boot.at.getTime() < DAY).length,
        restartsRecent: recentRestarts(node.boots ?? [], now),
        lastResetReason: node.boots?.at(-1)?.reason ?? null,
        spark: sparks.get(node._id) ?? [],
      };
    });

    const byDay = new Map(days.map((row) => [row._id, row]));
    const series = Array.from({ length: 30 }, (_, index) => {
      const day = utcDay(new Date(now - (29 - index) * DAY));
      const row = byDay.get(day);
      return { day, units: row?.units ?? 0, validUploads: row?.validUploads ?? 0 };
    });
    const sum = (count: number) => series.slice(-count).reduce((total, row) => total + row.units, 0);
    const memberSince = [wallet?.firstSeenAt, nodeDocs[0]?.createdAt].filter((value): value is Date => Boolean(value)).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
    const streak = streakDays(allDays as string[], today);
    const rank = ranked ? above + 1 : null;
    const ai = events[0] ?? { total: 0, labelled: 0, firstLabel: null };

    const profile: Profile = {
      address: owner,
      banned: Boolean(wallet?.banned),
      memberSince: memberSince?.toISOString() ?? null,
      rewardUnits: units,
      validUploads: wallet?.validUploads ?? 0,
      rank,
      rankedWallets,
      gapToNext: nextAbove ? nextAbove.rewardUnits - units : null,
      tier: tierFor(units),
      streak,
      earnings: { today: series.at(-1)!.units, last7: sum(7), last30: sum(30), days: series },
      nodes,
      ai: {
        events: ai.total,
        labelled: ai.labelled,
        toLabel: toLabel.map((event) => ({ id: event._id!.toHexString(), nodeId: event.nodeId, sensor: event.sensor, endedAt: event.endedAt.toISOString(), guess: event.prediction?.label ?? null })),
      },
      activity: activity.map((item) => ({ ts: item.ts.toISOString(), kind: item.kind, nodeId: item.nodeId, text: item.text, ref: item.ref })),
      achievements: achievementsFor({
        nodes: nodes.length,
        multiSensor: nodes.some((node) => node.sensors.length > 1),
        countries: new Set(nodes.map((node) => node.countryCode).filter(Boolean)).size,
        validUploads: wallet?.validUploads ?? 0,
        streak,
        bestUptime: Math.max(0, ...nodes.map((node) => node.uptime24h)),
        labelled: ai.labelled,
        rank,
        tierIndex: ["Sniffer", "Scout", "Tracker", "Nose", "Master Nose"].indexOf(tierFor(units).name),
      }),
      incoming: offers.map((offer) => {
        const node = offered.find((item) => item._id === offer.nodeId);
        const identity = nodeIdentity({ id: offer.nodeId, name: node?.name, avatar: node?.avatar });
        return { nodeId: offer.nodeId, name: identity.name, avatar: identity.avatar, from: offer.from, expiresAt: offer.expiresAt.toISOString() };
      }),
      rules: { rewardPerUpload: settings.rewardPerUpload, dailyCapPerNode: settings.dailyCapPerNode, rewardsEnabled: settings.rewardsEnabled, minFirmware: settings.minFirmware },
    };
    return Response.json(profile, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not build profile.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
