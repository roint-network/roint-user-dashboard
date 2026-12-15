import { isAddress } from "viem";
import { networkDb, type RewardDayDoc, type WalletDoc } from "@/app/lib/network-db";
import { tierFor } from "@/app/lib/rewards";

/** A wallet's test-reward balance, rank, tier, and daily history (last 14 days). */
export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address } = await context.params;
  if (!isAddress(address)) return Response.json({ error: "Invalid wallet address." }, { status: 400 });
  const owner = address.toLowerCase();
  try {
    const db = await networkDb();
    const wallets = db.collection<WalletDoc>("wallets");
    const wallet = await wallets.findOne({ _id: owner });
    const units = wallet?.rewardUnits ?? 0;
    const rank = wallet && !wallet.banned ? (await wallets.countDocuments({ rewardUnits: { $gt: units }, banned: { $ne: true } })) + 1 : null;
    const since = new Date(Date.now() - 13 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const days = await db
      .collection<RewardDayDoc>("reward_days")
      .aggregate<{ _id: string; units: number; validUploads: number }>([
        { $match: { owner, day: { $gte: since } } },
        { $group: { _id: "$day", units: { $sum: "$units" }, validUploads: { $sum: "$validUploads" } } },
        { $sort: { _id: 1 } },
      ])
      .toArray();
    return Response.json(
      {
        address: owner,
        rewardUnits: units,
        validUploads: wallet?.validUploads ?? 0,
        rank,
        tier: tierFor(units),
        claimable: false,
        days: days.map((day) => ({ day: day._id, units: day.units, validUploads: day.validUploads })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read wallet.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
