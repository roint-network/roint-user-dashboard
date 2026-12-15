"use client";

import { track } from "@/app/lib/track";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CHAIN_PRESETS, publicConfig, DEFAULT_SETTINGS, type ChainConfig, type PublicConfig } from "@/app/lib/settings";
import { SITE_URL } from "@/app/lib/site-metadata";

type EthereumRequest = {
  method: string;
  params?: unknown[];
};

export type EthereumProvider = {
  request: (request: EthereumRequest) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

/** The chain the network currently runs on (Testnet or Mainnet, chosen in the admin console). */
export type ActiveChain = ChainConfig & { chainIdHex: string };

function withHex(chain: ChainConfig): ActiveChain {
  return { ...chain, chainIdHex: `0x${chain.chainId.toString(16)}` };
}

type WalletContextValue = {
  chain: ActiveChain;
  config: PublicConfig;
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToAgung: () => Promise<void>;
};

const WalletContext = createContext<WalletContextValue | null>(null);

// Injected wallets keep the site authorized after "disconnect", so remember the
// user's choice and skip silent reconnection until they connect again. The choice is a cookie
// on the site's domain, shared by roint.network and app.roint.network: signing out on one signs
// out on both (each origin has its own wallet permission and storage otherwise).
const DISCONNECTED_KEY = "roint:wallet-disconnected";
const DISCONNECTED_COOKIE = "roint_wallet_signed_out";

/** "; domain=roint.network" on the site's hosts, so every subdomain sees the cookie; nothing locally. */
function cookieDomain(): string {
  const site = new URL(SITE_URL).hostname;
  const host = window.location.hostname;
  return host === site || host.endsWith(`.${site}`) ? `; domain=${site}` : "";
}

function readDisconnected(): boolean {
  try {
    if (document.cookie.split("; ").includes(`${DISCONNECTED_COOKIE}=1`)) return true;
    return window.localStorage.getItem(DISCONNECTED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDisconnected(disconnected: boolean): void {
  try {
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = disconnected
      ? `${DISCONNECTED_COOKIE}=1; path=/; max-age=31536000; samesite=lax${cookieDomain()}${secure}`
      : `${DISCONNECTED_COOKIE}=; path=/; max-age=0; samesite=lax${cookieDomain()}${secure}`;
    // Earlier versions kept the choice per origin; clear it so it can't outlive a reconnect.
    window.localStorage.removeItem(DISCONNECTED_KEY);
  } catch {
    // Storage can be unavailable (private mode); the in-memory state still applies.
  }
}

// EIP-6963: wallets announce themselves, so one can be found even when several extensions
// fight over (or break) window.ethereum.
type AnnouncedWallet = { info: { rdns: string; name: string }; provider: EthereumProvider };
const announced: AnnouncedWallet[] = [];

function discoverWallets(): void {
  window.addEventListener("eip6963:announceProvider", (event) => {
    const detail = (event as CustomEvent<AnnouncedWallet>).detail;
    if (detail?.provider && !announced.some((wallet) => wallet.info.rdns === detail.info.rdns)) announced.push(detail);
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}

/** MetaMask when announced, else the injected provider, else any announced wallet. */
export function getProvider(): EthereumProvider | undefined {
  return announced.find((wallet) => wallet.info.rdns === "io.metamask")?.provider ?? window.ethereum ?? announced[0]?.provider;
}

function getErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? (error as { code: unknown }).code : null;
  if (code === 4001) return "The request was rejected in your wallet.";
  if (code === -32002) return "Your wallet already has a request waiting. Open the wallet extension to approve it.";
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") return error.message;
  return "Wallet request failed. Please try again.";
}

async function switchWalletToChain(provider: EthereumProvider, chain: ActiveChain): Promise<void> {
  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chain.chainIdHex }],
    });
  } catch (error) {
    if (
      typeof error !== "object" ||
      error === null ||
      !("code" in error) ||
      error.code !== 4902
    ) {
      throw error;
    }

    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: chain.chainIdHex,
          chainName: chain.name,
          nativeCurrency: { name: chain.currency, symbol: chain.currency, decimals: 18 },
          rpcUrls: [chain.rpcUrl],
          blockExplorerUrls: [chain.explorerUrl],
        },
      ],
    });
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chain.chainIdHex }],
    });
  }
}

export function Web3Providers({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig>(() => publicConfig(DEFAULT_SETTINGS));
  const chain = useMemo(() => withHex(config.chain ?? CHAIN_PRESETS.testnet), [config.chain]);

  // Live network config from the admin console (active chain, joining, announcement).
  useEffect(() => {
    let active = true;
    const load = () =>
      fetch("/api/config", { cache: "no-store" })
        .then((response) => (response.ok ? (response.json() as Promise<PublicConfig>) : null))
        .then((next) => {
          if (active && next) setConfig(next);
        })
        .catch(() => undefined);
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    discoverWallets();
    const provider = getProvider();
    if (!provider) return;

    let active = true;
    const readChainId = async () => {
      const value = await provider.request({ method: "eth_chainId" });
      if (active && typeof value === "string") {
        setChainId(Number.parseInt(value, 16));
      }
    };
    const readAccounts = async () => {
      if (readDisconnected()) return;
      const value = await provider.request({ method: "eth_accounts" });
      if (!active || !Array.isArray(value)) return;
      const accounts = value.filter(
        (account): account is string => typeof account === "string",
      );
      setAddress(accounts[0] ?? null);
      setIsConnected(accounts.length > 0);
    };
    const handleAccountsChanged = (...args: unknown[]) => {
      if (readDisconnected()) return;
      const accounts = args[0];
      if (!Array.isArray(accounts)) return;
      const nextAddress = accounts.find(
        (account): account is string => typeof account === "string",
      );
      setAddress(nextAddress ?? null);
      setIsConnected(Boolean(nextAddress));
    };
    const handleChainChanged = (...args: unknown[]) => {
      if (typeof args[0] === "string") {
        setChainId(Number.parseInt(args[0], 16));
      }
    };

    void Promise.all([readAccounts(), readChainId()]).catch((loadError: unknown) => {
      if (active) console.error("Could not read injected wallet state.", loadError);
    });
    provider.on?.("accountsChanged", handleAccountsChanged);
    provider.on?.("chainChanged", handleChainChanged);
    // Signing out or in on the other host (or another tab) applies when this tab is looked at again.
    const recheck = () => {
      if (document.visibilityState !== "visible") return;
      if (readDisconnected()) {
        setAddress(null);
        setIsConnected(false);
      } else {
        void readAccounts().catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("focus", recheck);

    return () => {
      active = false;
      provider.removeListener?.("accountsChanged", handleAccountsChanged);
      provider.removeListener?.("chainChanged", handleChainChanged);
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("focus", recheck);
    };
  }, []);

  const switchToAgung = useCallback(async () => {
    const provider = getProvider();
    if (!provider) {
      setError("Install an EVM wallet such as MetaMask to switch networks.");
      return;
    }
    setError(null);
    try {
      await switchWalletToChain(provider, chain);
      const value = await provider.request({ method: "eth_chainId" });
      if (typeof value !== "string" || Number.parseInt(value, 16) !== chain.chainId) {
        throw new Error(`The wallet did not switch to ${chain.name}.`);
      }
      setChainId(chain.chainId);
    } catch (switchError) {
      setError(getErrorMessage(switchError));
    }
  }, [chain]);

  const connect = useCallback(async () => {
    const provider = getProvider();
    if (!provider) {
      setError("No wallet found. Install MetaMask (or another EVM wallet) and reload the page.");
      return;
    }

    setIsConnecting(true);
    setError(null);
    try {
      const value = await provider.request({ method: "eth_requestAccounts" });
      if (!Array.isArray(value) || typeof value[0] !== "string") {
        throw new Error("The wallet did not return an account.");
      }
      await switchWalletToChain(provider, chain);
      const network = await provider.request({ method: "eth_chainId" });
      if (typeof network !== "string" || Number.parseInt(network, 16) !== chain.chainId) {
        throw new Error(`The wallet did not switch to ${chain.name}.`);
      }
      writeDisconnected(false);
      track("wallet_connected");
      setAddress(value[0]);
      setChainId(chain.chainId);
      setIsConnected(true);
    } catch (connectError) {
      setError(getErrorMessage(connectError));
    } finally {
      setIsConnecting(false);
    }
  }, [chain]);

  const disconnect = useCallback(() => {
    writeDisconnected(true);
    // Best effort: MetaMask and some other wallets support revoking the site's access.
    void getProvider()
      ?.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] })
      .catch(() => undefined);
    setAddress(null);
    setIsConnected(false);
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      chain,
      config,
      address: isConnected ? address : null,
      chainId,
      isConnecting,
      error,
      connect,
      disconnect,
      switchToAgung,
    }),
    [chain, config, address, chainId, isConnected, isConnecting, error, connect, disconnect, switchToAgung],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error("useWallet must be used inside Web3Providers.");
  }
  return context;
}
