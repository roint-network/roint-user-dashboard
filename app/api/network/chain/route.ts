import { connection } from "next/server";
import { formatEther } from "viem";
import { anchorAccount, chainClients } from "@/app/lib/chain";
import { networkDb, type AnchorDoc } from "@/app/lib/network-db";
import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

/** The on-chain side of the network: the anchor wallet, its balance, and how many commitments are where. */
export async function GET() {
  await connection();
  try {
    const settings = await getSettings();
    const target = activeChain(settings);
    const account = anchorAccount();
    const db = await networkDb();
    const [counts, lastConfirmed, latestBlock, balance] = await Promise.all([
      db.collection<AnchorDoc>("anchors").aggregate<{ _id: AnchorDoc["status"]; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray(),
      db.collection<AnchorDoc>("anchors").findOne({ status: "confirmed" }, { sort: { blockTime: -1 }, projection: { blockNumber: 1, blockTime: 1, txHash: 1 } }),
      chainClients(target).publicClient.getBlockNumber().catch(() => null),
      account ? chainClients(target).publicClient.getBalance({ address: account.address }).catch(() => null) : Promise.resolve(null),
    ]);
    const byStatus = Object.fromEntries(counts.map((row) => [row._id, row.n])) as Partial<Record<AnchorDoc["status"], number>>;
    return Response.json(
      {
        chain: { name: target.name, chainId: target.chainId, currency: target.currency, explorerUrl: target.explorerUrl },
        network: settings.network,
        anchoringEnabled: settings.anchoringEnabled,
        intervalMinutes: settings.anchorIntervalMinutes,
        wallet: account ? { address: account.address, balance: balance === null ? null : formatEther(balance), needsFunds: balance !== null && balance < BigInt(10) ** BigInt(15), faucetUrl: target.faucetUrl } : null,
        latestBlock: latestBlock === null ? null : Number(latestBlock),
        counts: { confirmed: byStatus.confirmed ?? 0, submitted: byStatus.submitted ?? 0, waiting: (byStatus["awaiting-key"] ?? 0) + (byStatus.failed ?? 0) },
        lastConfirmed: lastConfirmed ? { blockNumber: lastConfirmed.blockNumber ?? null, blockTime: lastConfirmed.blockTime?.toISOString() ?? null, txHash: lastConfirmed.txHash } : null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read chain status.", error);
    return Response.json({ error: "Chain status is unavailable." }, { status: 503 });
  }
}
