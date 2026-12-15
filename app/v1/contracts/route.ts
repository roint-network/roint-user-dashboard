import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";
import { ok, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

export async function GET() {
  const chain = activeChain(await getSettings());
  return ok({ chainId: chain.chainId, name: chain.name, explorerUrl: chain.explorerUrl, nodeRegistry: chain.registryAddress, token: chain.tokenAddress, rewardDistributor: chain.distributorAddress }, undefined, 60);
}
