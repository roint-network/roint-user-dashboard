import { connection } from "next/server";
import { hiddenNodeIds, visibleNodes } from "@/app/lib/demo-server";
import { networkDb, type NodeDoc, type ReadingDoc, type RewardDayDoc } from "@/app/lib/network-db";

export type NetworkHistory = {
  /** Valid and flagged uploads per UTC day, last 14 days (every day present). */
  daily: { t: string; valid: number; flagged: number }[];
  /** Nodes registered so far, at the end of each UTC day, last 30 days. */
  growth: { t: string; nodes: number }[];
  /** tROINT micro-units earned per UTC day, last 14 days. */
  rewards: { t: string; units: number }[];
  /** Readings by quality flag, last 24 hours. */
  quality: { flag: string; readings: number }[];
};

const DAY = 24 * 3600 * 1000;

function utcMidnight(ms: number) {
  return Math.floor(ms / DAY) * DAY;
}

function days(count: number, today: number) {
  return Array.from({ length: count }, (_, index) => new Date(today - (count - 1 - index) * DAY).toISOString());
}

/** Longer-range network charts. Aggregates only. */
export async function GET() {
  await connection();
  try {
    const db = await networkDb();
    const today = utcMidnight(Date.now());
    const since14 = new Date(today - 13 * DAY);
    const since30 = new Date(today - 29 * DAY);
    const readings = db.collection<ReadingDoc>("readings");
    const hidden = await hiddenNodeIds(db);
    const [daily, before, joined, rewards, quality] = await Promise.all([
      readings
        .aggregate<{ _id: { day: Date; hash: string }; ok: boolean }>([
          { $match: { ts: { $gte: since14 }, ...visibleNodes("nodeId", hidden) } },
          { $group: { _id: { day: { $dateTrunc: { date: "$ts", unit: "day" } }, hash: "$uploadHash" }, ok: { $min: { $eq: ["$flag", "ok"] } } } },
        ])
        .toArray(),
      db.collection<NodeDoc>("nodes").countDocuments({ createdAt: { $lt: since30 }, status: { $ne: "revoked" }, ...visibleNodes("_id", hidden) }),
      db
        .collection<NodeDoc>("nodes")
        .aggregate<{ _id: Date; n: number }>([
          { $match: { createdAt: { $gte: since30 }, status: { $ne: "revoked" }, ...visibleNodes("_id", hidden) } },
          { $group: { _id: { $dateTrunc: { date: "$createdAt", unit: "day" } }, n: { $sum: 1 } } },
        ])
        .toArray(),
      db
        .collection<RewardDayDoc>("reward_days")
        .aggregate<{ _id: string; units: number }>([
          { $match: { day: { $gte: since14.toISOString().slice(0, 10) }, ...visibleNodes("nodeId", hidden) } },
          { $group: { _id: "$day", units: { $sum: "$units" } } },
        ])
        .toArray(),
      readings
        .aggregate<{ _id: string; n: number }>([
          { $match: { ts: { $gte: new Date(Date.now() - DAY) }, ...visibleNodes("nodeId", hidden) } },
          { $group: { _id: "$flag", n: { $sum: 1 } } },
          { $sort: { n: -1 } },
        ])
        .toArray(),
    ]);

    const perDay = new Map<string, { valid: number; flagged: number }>();
    for (const row of daily) {
      const key = row._id.day.toISOString();
      const entry = perDay.get(key) ?? { valid: 0, flagged: 0 };
      if (row.ok) entry.valid += 1;
      else entry.flagged += 1;
      perDay.set(key, entry);
    }
    const joinedByDay = new Map(joined.map((row) => [row._id.toISOString(), row.n]));
    let running = before;
    const rewardByDay = new Map(rewards.map((row) => [row._id, row.units]));

    const history: NetworkHistory = {
      daily: days(14, today).map((t) => ({ t, ...(perDay.get(t) ?? { valid: 0, flagged: 0 }) })),
      growth: days(30, today).map((t) => {
        running += joinedByDay.get(t) ?? 0;
        return { t, nodes: running };
      }),
      rewards: days(14, today).map((t) => ({ t, units: rewardByDay.get(t.slice(0, 10)) ?? 0 })),
      quality: quality.map((row) => ({ flag: row._id, readings: row.n })),
    };
    return Response.json(history, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not read network history.", error);
    return Response.json({ error: "Network history is unavailable." }, { status: 503 });
  }
}
