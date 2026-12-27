"use client";

import { useCallback, useEffect, useState } from "react";
import { encodeFunctionData } from "viem";
import { formatUnits18 } from "@/app/lib/format";
import { REWARD_DISTRIBUTOR_ABI } from "@/app/lib/rewards-abi";
import { useNow } from "@/app/lib/use-live";
import { getProvider, useWallet } from "@/app/providers/Web3Providers";

type ClaimState = {
  enabled: boolean;
  chainId: number;
  explorerUrl: string;
  distributor: `0x${string}`;
  token: `0x${string}`;
  epoch: { number: number; root: string; txHash: string | null } | null;
  pending: { number: number; activatesAt: string; amount: string } | null;
  cumulative: string;
  claimed: string;
  claimable: string;
  proof: `0x${string}`[] | null;
  balance: string;
  earned: string;
  lastPublishedAt: string | null;
};

function tokens(wei: string | bigint): string {
  return formatUnits18(BigInt(wei));
}

/** RewardDistributor custom errors, by selector. */
const INVALID_PROOF = "09bde339";
const NOTHING_TO_CLAIM = "969bf728";
/** A root this close to activating may switch inside the claim's own block: wait it out first. */
const ROOT_SWITCH_MARGIN_MS = 90_000;
/** Block timestamps can trail the clock; wait this much past activation before claiming. */
const BLOCK_SLACK_MS = 15_000;

function revertSelector(error: unknown): string | null {
  const text = JSON.stringify(error, Object.getOwnPropertyNames(error ?? {})) ?? "";
  return text.includes(INVALID_PROOF) ? INVALID_PROOF : text.includes(NOTHING_TO_CLAIM) ? NOTHING_TO_CLAIM : null;
}

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function friendly(error: unknown): string {
  const selector = revertSelector(error);
  if (selector === NOTHING_TO_CLAIM) return "Everything in this root is already claimed.";
  if (selector === INVALID_PROOF) return "A new reward root went live while you were claiming. Press Claim again.";
  const code = typeof error === "object" && error !== null && "code" in error ? (error as { code: unknown }).code : null;
  if (code === 4001) return "You cancelled the transaction in your wallet.";
  const message = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "The claim failed.";
  return /insufficient funds/i.test(message) ? "Your wallet needs a little AGUNG for gas. Get some free from the Peaq faucet." : message.slice(0, 200);
}

/** On-chain tROINT: what this wallet holds, can claim now, and what the next root adds. */
export function ClaimCard({ address }: { address: string }) {
  const wallet = useWallet();
  const now = useNow(1000);
  const [state, setState] = useState<ClaimState | null>(null);
  const [phase, setPhase] = useState<"idle" | "checking" | "waiting" | "signing" | "mining" | "done">("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<ClaimState | null> => {
    const response = await fetch(`/api/rewards/claim?address=${address}`, { cache: "no-store" }).catch(() => null);
    if (!response?.ok) return null;
    const next = (await response.json()) as ClaimState;
    setState(next);
    return next;
  }, [address]);
  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [load]);

  if (!state) return null;
  if (!state.enabled) return null;
  const isOwner = wallet.address?.toLowerCase() === address.toLowerCase();
  const claimable = BigInt(state.claimable);
  const pendingIn = state.pending ? Math.max(0, Date.parse(state.pending.activatesAt) - now) : 0;

  async function claim() {
    const provider = getProvider();
    const from = wallet.address;
    if (!provider || !state?.proof || !from) return;
    setError(null);
    setTxHash(null);
    try {
      if (wallet.chainId !== state.chainId) await wallet.switchToAgung();
      // A proof only matches the root that is active when the claim is mined. Fetch it fresh,
      // let a root that is about to go live do so first, then dry-run the claim, so a stale
      // proof never costs gas.
      setPhase("checking");
      let current = await load();
      const activatesAt = current?.pending ? Date.parse(current.pending.activatesAt) : 0;
      if (activatesAt && activatesAt - Date.now() < ROOT_SWITCH_MARGIN_MS) {
        setPhase("waiting");
        await sleep(Math.max(0, activatesAt - Date.now()) + BLOCK_SLACK_MS);
        current = await load();
      }
      const callFor = (claimState: ClaimState) => ({
        from,
        to: claimState.distributor,
        data: encodeFunctionData({ abi: REWARD_DISTRIBUTOR_ABI, functionName: "claim", args: [address as `0x${string}`, BigInt(claimState.cumulative), claimState.proof!] }),
      });
      const dryRun = (claimState: ClaimState) => provider.request({ method: "eth_call", params: [callFor(claimState), "latest"] });
      if (!current?.proof || BigInt(current.claimable) === BigInt(0)) throw new Error("Nothing to claim right now.");
      try {
        await dryRun(current);
      } catch (problem) {
        if (revertSelector(problem) !== INVALID_PROOF) throw problem;
        current = await load(); // the root changed under us: one fresh proof
        if (!current?.proof || BigInt(current.claimable) === BigInt(0)) throw new Error("Nothing to claim right now.");
        await dryRun(current);
      }
      setPhase("signing");
      const hash = (await provider.request({ method: "eth_sendTransaction", params: [callFor(current)] })) as string;
      setTxHash(hash);
      setPhase("mining");
      for (let i = 0; i < 90; i += 1) {
        const receipt = (await provider.request({ method: "eth_getTransactionReceipt", params: [hash] }).catch(() => null)) as { status?: string } | null;
        if (receipt?.status) {
          if (receipt.status !== "0x1") throw new Error("The transaction reverted. Refresh and try again.");
          setPhase("done");
          await load();
          return;
        }
        await sleep(2000);
      }
      throw new Error("Still waiting for the transaction. Check it on Subscan.");
    } catch (problem) {
      setError(friendly(problem));
      setPhase("idle");
    }
  }

  async function addToken() {
    await getProvider()
      ?.request({ method: "wallet_watchAsset", params: { type: "ERC20", options: { address: state!.token, symbol: "tROINT", decimals: 18 } } as unknown as unknown[] })
      .catch(() => undefined);
  }

  return (
    <section className="card claim-card">
      <div className="card-head">
        <h3 className="m-0">tROINT on-chain</h3>
        <a className="text-sm text-link" href={`${state.explorerUrl}/account/${state.distributor}`} target="_blank" rel="noopener noreferrer">Reward contract ↗</a>
      </div>
      <dl className="claim-card__figures">
        <div><dt>In your wallet</dt><dd>{tokens(state.balance)}</dd><small>tROINT on Peaq</small></div>
        <div data-accent={claimable > BigInt(0)}><dt>Claimable now</dt><dd>{tokens(claimable)}</dd><small>{state.epoch ? `root #${state.epoch.number}` : "no root published yet"}</small></div>
        <div>
          <dt>Next root</dt>
          <dd>{state.pending ? `+${tokens(state.pending.amount)}` : "—"}</dd>
          <small>{state.pending ? (pendingIn > 0 ? `claimable in ${Math.ceil(pendingIn / 60000)} min` : "claimable now; refreshing…") : "published daily from your earnings"}</small>
        </div>
      </dl>

      {isOwner && (
        <div className="button-row mt-4">
          <button type="button" className="button button--brand" disabled={claimable === BigInt(0) || (phase !== "idle" && phase !== "done")} onClick={() => void claim()}>
            {phase === "checking" ? "Checking your proof…" : phase === "waiting" ? "A new root is going live, one moment…" : phase === "signing" ? "Confirm in your wallet…" : phase === "mining" ? "Claiming on Peaq…" : claimable > BigInt(0) ? `Claim ${tokens(claimable)} tROINT` : "Nothing to claim yet"}
          </button>
          <button type="button" className="button button--secondary" onClick={() => void addToken()}>Add tROINT to wallet</button>
        </div>
      )}
      {txHash && (
        <p className={`mt-3 mb-0 text-sm ${phase === "done" ? "text-accent-ink" : "text-muted"}`}>
          {phase === "done" ? "✓ Claimed. " : "Transaction sent. "}
          <a className="text-link mono" href={`${state.explorerUrl}/tx/${txHash}`} target="_blank" rel="noopener noreferrer">{txHash.slice(0, 10)}…{txHash.slice(-8)} ↗</a>
        </p>
      )}
      {error && <p className="notice notice--warn mt-3 mb-0" role="alert">{error}</p>}
      <p className="mt-3 mb-0 text-xs text-muted">
        Totals are published on Peaq once a day and become claimable 10 minutes later. Claiming costs a tiny AGUNG fee.{" "}
        {state.epoch ? <a className="text-link" href={`/api/rewards/epochs/${state.epoch.number}`} target="_blank" rel="noopener noreferrer">Check list #{state.epoch.number}</a> : null}
        {state.epoch?.txHash ? <> · <a className="text-link" href={`${state.explorerUrl}/tx/${state.epoch.txHash}`} target="_blank" rel="noopener noreferrer">its transaction ↗</a></> : null}
      </p>
    </section>
  );
}
