import { networkDb, type NodeDoc, type WalletDoc } from "@/app/lib/network-db";
import { getSettings } from "@/app/lib/settings-server";
import { tierFor } from "@/app/lib/rewards";

/**
 * Wallets ranked by test rewards earned from valid uploads. ?origin=real|simulated|all (default all);
 * ranks count within the chosen group. Simulated wallets earn off-chain only.
 */
export async function GET(request: Request) {
  const origin = new URL(request.url).searchParams.get("origin");
  const filter: Record<string, unknown> = { banned: { $ne: true } };
  if (origin === "real") filter.simulated = { $ne: true };
  else if (origin === "simulated") filter.simulated = true;
  try {
    const db = await networkDb();
    // Simulated wallets only while the demo network is on (Admin → Settings).
    if (!(await getSettings()).demoNetwork) filter.simulated = { $ne: true };
    const wallets = await db.collection<WalletDoc>("wallets").find(filter, { sort: { rewardUnits: -1, firstSeenAt: 1 }, limit: 100 }).toArray();
    const nodeCounts = await db
      .collection<NodeDoc>("nodes")
      .aggregate<{ _id: string; nodes: number; countries: string[] }>([
        { $group: { _id: "$owner", nodes: { $sum: 1 }, countries: { $addToSet: "$countryCode" } } },
      ])
      .toArray();
    const byOwner = new Map(nodeCounts.map((row) => [row._id, row]));
    return Response.json(
      {
        wallets: wallets.map((wallet, index) => ({
          rank: index + 1,
          address: wallet._id,
          rewardUnits: wallet.rewardUnits,
          validUploads: wallet.validUploads,
          tier: tierFor(wallet.rewardUnits).name,
          nodes: byOwner.get(wallet._id)?.nodes ?? 0,
          countries: (byOwner.get(wallet._id)?.countries ?? []).filter(Boolean),
          simulated: Boolean(wallet.simulated),
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read leaderboard.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
