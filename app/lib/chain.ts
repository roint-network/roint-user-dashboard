import "server-only";

import { createPublicClient, createWalletClient, defineChain, http, type Chain } from "viem";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import type { ChainConfig } from "./settings.ts";

/** viem chain for the network's active chain (testnet or mainnet, chosen in the admin console). */
export function viemChain(target: ChainConfig): Chain {
  return defineChain({
    id: target.chainId,
    name: target.name,
    nativeCurrency: { name: target.currency, symbol: target.currency, decimals: 18 },
    rpcUrls: { default: { http: [target.rpcUrl] } },
  });
}

/**
 * The dedicated anchor wallet from ROINT_ANCHOR_PRIVATE_KEY (a funded, single-purpose
 * testnet key). Null when unset, in which case batches are sealed and wait for it.
 */
export function anchorAccount(): PrivateKeyAccount | null {
  const key = process.env.ROINT_ANCHOR_PRIVATE_KEY?.trim();
  return key && /^0x[0-9a-fA-F]{64}$/.test(key) ? privateKeyToAccount(key as `0x${string}`) : null;
}

export function chainClients(target: ChainConfig) {
  const chain = viemChain(target);
  const transport = http(target.rpcUrl, { timeout: 15_000, retryCount: 1 });
  const account = anchorAccount();
  return {
    chain,
    account,
    publicClient: createPublicClient({ chain, transport }),
    walletClient: account ? createWalletClient({ account, chain, transport }) : null,
  };
}
