import { connection } from "next/server";
import { isAddress } from "viem";
import { chainClients } from "@/app/lib/chain";
import { networkDb, type RewardEpochDoc, type WalletDoc } from "@/app/lib/network-db";
import { buildRewardTree, UNIT_TO_WEI } from "@/app/lib/reward-tree";
import { REWARD_DISTRIBUTOR_ABI, ROINT_TOKEN_ABI } from "@/app/lib/rewards-abi";
import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

/**
 * What `address` can claim on-chain right now: its proof against the distributor's active root
 * (read from the chain, not trusted from the database), what it already claimed, and its
 * token balance. Amounts are wei as decimal strings.
 */
export async function GET(request: Request) {
  await connection();
  const address = new URL(request.url).searchParams.get("address") ?? "";
  if (!isAddress(address)) return Response.json({ error: "Invalid wallet address." }, { status: 400 });
  const settings = await getSettings();
  const chain = activeChain(settings);
  if (!chain.distributorAddress || !chain.tokenAddress) return Response.json({ enabled: false }, { headers: { "Cache-Control": "no-store" } });
  const distributor = chain.distributorAddress as `0x${string}`;
  const token = chain.tokenAddress as `0x${string}`;
  try {
    const { publicClient } = chainClients(chain);
    const db = await networkDb();
    const [active, pending, claimed, balance, wallet] = await Promise.all([
      publicClient.readContract({ address: distributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "activeEpoch" }),
      publicClient.readContract({ address: distributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "pendingEpoch" }),
      publicClient.readContract({ address: distributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "claimed", args: [address] }),
      publicClient.readContract({ address: token, abi: ROINT_TOKEN_ABI, functionName: "balanceOf", args: [address] }),
      db.collection<WalletDoc>("wallets").findOne({ _id: address.toLowerCase() }, { projection: { rewardUnits: 1 } }),
    ]);
    const epochs = db.collection<RewardEpochDoc>("reward_epochs");
    const zero = `0x${"0".repeat(64)}`;
    const activeDoc = active.root === zero ? null : await epochs.findOne({ distributor: chain.distributorAddress.toLowerCase(), root: active.root });
    const tree = activeDoc ? buildRewardTree(activeDoc.entries.map((entry) => ({ account: entry.account, cumulative: BigInt(entry.cumulative) }))) : null;
    const proof = tree?.proof(address) ?? null;
    const cumulative = proof ? BigInt(tree!.entries.find((entry) => entry.account.toLowerCase() === address.toLowerCase())!.cumulative) : BigInt(0);
    const claimable = cumulative > claimed ? cumulative - claimed : BigInt(0);
    const pendingEntry = pending.root === zero ? null : await epochs.findOne({ distributor: chain.distributorAddress.toLowerCase(), root: pending.root }, { projection: { entries: 1 } });
    const pendingCumulative = BigInt(pendingEntry?.entries.find((entry) => entry.account.toLowerCase() === address.toLowerCase())?.cumulative ?? "0");
    const last = await epochs.findOne({ distributor: chain.distributorAddress.toLowerCase(), status: "confirmed" }, { sort: { number: -1 }, projection: { createdAt: 1 } });
    return Response.json(
      {
        enabled: true,
        chainId: chain.chainId,
        explorerUrl: chain.explorerUrl,
        distributor,
        token,
        epoch: active.root === zero ? null : { number: Number(active.number), root: active.root, txHash: activeDoc?.txHash ?? null },
        pending: pending.root === zero ? null : { number: Number(pending.number), activatesAt: new Date(Number(pending.activatesAt) * 1000).toISOString(), amount: (pendingCumulative > cumulative ? pendingCumulative - cumulative : BigInt(0)).toString() },
        cumulative: cumulative.toString(),
        claimed: claimed.toString(),
        claimable: claimable.toString(),
        proof,
        balance: balance.toString(),
        earned: (BigInt(Math.floor(wallet?.rewardUnits ?? 0)) * UNIT_TO_WEI).toString(),
        lastPublishedAt: last?.createdAt.toISOString() ?? null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read claim state.", error);
    return Response.json({ error: "The chain or the network database is unavailable." }, { status: 503 });
  }
}
