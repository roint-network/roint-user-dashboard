import { connection } from "next/server";
import { networkDb, type RewardEpochDoc } from "@/app/lib/network-db";
import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

/**
 * The full published list of one reward root, so anyone can rebuild the Merkle tree, check
 * its root and data hash against the chain, and see every wallet's total. ?format=csv for the
 * exact bytes the data hash covers.
 */
export async function GET(request: Request, context: { params: Promise<{ number: string }> }) {
  await connection();
  const { number } = await context.params;
  const settings = await getSettings();
  const distributor = activeChain(settings).distributorAddress?.toLowerCase();
  if (!distributor || !/^\d{1,9}$/.test(number)) return Response.json({ error: "Not found." }, { status: 404 });
  const db = await networkDb();
  const epoch = await db.collection<RewardEpochDoc>("reward_epochs").findOne({ _id: `${distributor}:${Number(number)}` });
  if (!epoch) return Response.json({ error: "Not found." }, { status: 404 });
  if (new URL(request.url).searchParams.get("format") === "csv") {
    return new Response(epoch.entries.map((entry) => `${entry.account},${entry.cumulative}\n`).join(""), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="roint-rewards-${epoch.number}.csv"` },
    });
  }
  const { _id, ...rest } = epoch;
  void _id;
  return Response.json(rest, { headers: { "Cache-Control": "public, max-age=60" } });
}
