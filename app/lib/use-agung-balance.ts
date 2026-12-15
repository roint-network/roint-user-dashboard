"use client";

import { getProvider } from "@/app/providers/Web3Providers";
import { useCallback, useEffect, useState } from "react";
import { formatUnits18 } from "@/app/lib/format";

type BalanceState = {
  address: string;
  balance: string | null;
  error: string | null;
};

/** Reads the connected wallet's native balance on the active chain through the injected provider. */
export function useAgungBalance(address: string | null, chainId: number | null, targetChainId: number) {
  const [state, setState] = useState<BalanceState | null>(null);
  const [loading, setLoading] = useState(false);
  const enabled = address !== null && chainId === targetChainId;

  const read = useCallback(async (account: string): Promise<BalanceState> => {
    try {
      const provider = getProvider();
      if (!provider) throw new Error("The wallet provider is no longer available.");
      const result = await provider.request({
        method: "eth_getBalance",
        params: [account, "latest"],
      });
      if (typeof result !== "string" || !/^0x[0-9a-f]+$/i.test(result)) {
        throw new Error("The wallet returned an invalid balance.");
      }
      return { address: account, balance: formatUnits18(BigInt(result)), error: null };
    } catch (error) {
      return {
        address: account,
        balance: null,
        error: error instanceof Error ? error.message : "Unable to read the testnet balance.",
      };
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!enabled || !address) return;
    setLoading(true);
    setState(await read(address));
    setLoading(false);
  }, [address, enabled, read]);

  useEffect(() => {
    if (!enabled || !address) return;
    let active = true;
    void read(address).then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [address, enabled, read]);

  const current = enabled && state?.address === address ? state : null;
  return {
    balance: current?.balance ?? null,
    error: current?.error ?? null,
    loading: enabled && (loading || current === null),
    refresh,
  };
}
