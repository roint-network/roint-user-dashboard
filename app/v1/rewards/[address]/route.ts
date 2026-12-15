import { isAddress } from "viem";
import { GET as claim } from "@/app/api/rewards/claim/route";
import { networkDb, type WalletDoc } from "@/app/lib/network-db";
import { amount, fail, internal, ok, preflight, relay, unitsAmount } from "@/app/lib/v1";

export const OPTIONS = preflight;

type Claim = { enabled: boolean; distributor?: string; epoch?: { number: number } | null; cumulative?: string; claimed?: string; claimable?: string; balance?: string; proof?: string[] | null; error?: string };

/** What a wallet earned (off-chain ledger) and its on-chain claim state. */
export async function GET(_request: Request, context: { params: Promise<{ address: string }> }) {
  const { address } = await context.params;
  if (!isAddress(address)) return fail(400, "address must be a wallet address.");
  const [wallet, result] = await Promise.all([
    networkDb().then((db) => db.collection<WalletDoc>("wallets").findOne({ _id: address.toLowerCase() }, { projection: { rewardUnits: 1, simulated: 1 } })).catch(() => null),
    internal<Claim>(claim, `/api/rewards/claim?address=${address}`),
  ]);
  if (result.status !== 200) return relay(result.status, result.body);
  const state = result.body;
  return ok(
    {
      address,
      simulated: Boolean(wallet?.simulated),
      earned: unitsAmount(wallet?.rewardUnits ?? 0),
      onChain: state.enabled
        ? {
            epoch: state.epoch?.number ?? null,
            cumulative: amount(state.cumulative ?? "0"),
            claimed: amount(state.claimed ?? "0"),
            claimable: amount(state.claimable ?? "0"),
            balance: amount(state.balance ?? "0"),
            proof: state.proof ?? null,
            distributor: state.distributor ?? "",
          }
        : null,
    },
    undefined,
    0,
  );
}
