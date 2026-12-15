import { connection } from "next/server";
import { networkDb, type RewardEpochDoc } from "@/app/lib/network-db";
import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

/** Published reward roots, newest first (summaries; /api/rewards/epochs/<n> has each full list). */
export async function GET() {
  await connection();
  const distributor = activeChain(await getSettings()).distributorAddress?.toLowerCase();
  if (!distributor) return Response.json({ epochs: [] });
  const db = await networkDb();
  const epochs = await db
    .collection<RewardEpochDoc>("reward_epochs")
    .find({ distributor }, { sort: { number: -1 }, limit: 30, projection: { entries: 0 } })
    .toArray();
  const counts = await db
    .collection<RewardEpochDoc>("reward_epochs")
    .aggregate<{ _id: string; wallets: number }>([{ $match: { distributor } }, { $project: { wallets: { $size: "$entries" } } }])
    .toArray();
  const wallets = new Map(counts.map((row) => [row._id, row.wallets]));
  return Response.json(
    {
      epochs: epochs.map((epoch) => ({
        number: epoch.number,
        root: epoch.root,
        total: epoch.total,
        wallets: wallets.get(epoch._id) ?? 0,
        dataHash: epoch.dataHash,
        status: epoch.status,
        txHash: epoch.txHash,
        blockNumber: epoch.blockNumber,
        activatesAt: epoch.activatesAt?.toISOString() ?? null,
        createdAt: epoch.createdAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
