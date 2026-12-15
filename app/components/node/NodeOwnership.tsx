"use client";

import Link from "@/app/i18n/Link";
import { useCallback, useEffect, useState } from "react";
import { isAddress } from "viem";
import { short } from "@/app/components/explorer/Explorer";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { acceptanceMessage, transferCancelMessage, transferMessage } from "@/app/lib/ownership";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";
import { absoluteUrl } from "@/app/lib/hosts";

type Transfer = {
  id: string;
  from: string;
  to: string;
  nonce: number;
  status: "offered" | "accepted" | "cancelled" | "expired";
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  onChain: { status: string; txHash: string | null; blockNumber: number | null; chainId: number } | null;
};
type TransferState = { owner: string; nonce: number; transfer: Transfer | null; history: { owner: string; since: string; via: "join" | "transfer" }[] };
export type OnChainIdentity = { registry: string; chainId: number; status: "queued" | "submitted" | "confirmed" | "failed"; txHash: string | null; blockNumber: number | null } | null;

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function personalSign(message: string, address: string): Promise<string> {
  if (!getProvider()) throw new Error("No wallet found in this browser.");
  return (await getProvider()!.request({ method: "personal_sign", params: [utf8Hex(message), address] })) as string;
}

function friendly(error: unknown) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return /reject|denied/i.test(message) ? "You cancelled the signature in your wallet." : message;
}

function useTransferState(nodeId: string) {
  const [state, setState] = useState<TransferState | null>(null);
  const load = useCallback(async () => {
    const response = await fetch(`/api/nodes/${nodeId}/transfer`, { cache: "no-store" }).catch(() => null);
    if (response?.ok) setState((await response.json()) as TransferState);
  }, [nodeId]);
  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(first);
  }, [load]);
  return { state, load };
}

/** On-chain identity (NodeRegistry) and ownership history for a node; the owner can transfer it here. */
export function NodeOwnership({ nodeId, onChain }: { nodeId: string; onChain: OnChainIdentity }) {
  const wallet = useWallet();
  const { chain } = wallet;
  const { state, load } = useTransferState(nodeId);
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (!state) return null;
  const isOwner = wallet.address?.toLowerCase() === state.owner;
  const open = state.transfer?.status === "offered" ? state.transfer : null;
  const link = typeof window === "undefined" ? "" : absoluteUrl(`/app/transfer/${nodeId}`, window.location.origin);
  const registry = chain.registryAddress;

  async function offer() {
    if (!wallet.address) return;
    setBusy(true);
    setError(null);
    try {
      const recipient = to.trim().toLowerCase();
      const signature = await personalSign(transferMessage(nodeId, state!.owner, recipient, state!.nonce), wallet.address);
      const response = await fetch(`/api/nodes/${nodeId}/transfer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: recipient, signature }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? `Couldn't create the offer (HTTP ${response.status}).`);
      setTo("");
      await load();
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!wallet.address || !open) return;
    setBusy(true);
    setError(null);
    try {
      const signature = await personalSign(transferCancelMessage(nodeId, open.nonce), wallet.address);
      const response = await fetch(`/api/nodes/${nodeId}/transfer/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signature }) });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error ?? "Couldn't cancel.");
      await load();
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Ownership &amp; on-chain identity</h3>
        <span className="text-sm text-muted">one ESP32 = one node = one owner</span>
      </div>
      <dl className="kv">
        <div>
          <dt>Owner</dt>
          <dd><Link href={`/profile/${state.owner}`} className="mono text-link">{short(state.owner)}</Link>{isOwner && <span className="badge badge--live ml-2">You</span>}</dd>
        </div>
        <div>
          <dt>Node registry</dt>
          <dd>
            {!registry ? (
              <span className="text-muted">Not deployed on {chain.name} yet. The join signatures are kept and will be registered when it is.</span>
            ) : onChain?.status === "confirmed" && onChain.registry.toLowerCase() === registry.toLowerCase() ? (
              <span>
                <span className="qbadge" data-ok="true">Registered on-chain</span>{" "}
                {onChain.txHash && <a href={`${chain.explorerUrl}/tx/${onChain.txHash}`} target="_blank" rel="noopener noreferrer" className="text-link">transaction ↗</a>}
                {onChain.blockNumber !== null && <> · block #{onChain.blockNumber.toLocaleString()}</>}
                <span className="block text-xs text-muted">The registry contract itself verified the chip&apos;s P-256 signature and the owner&apos;s wallet signature.</span>
              </span>
            ) : onChain?.status === "submitted" ? (
              <span className="qbadge" data-state="sent">Registering… <a href={`${chain.explorerUrl}/tx/${onChain.txHash}`} target="_blank" rel="noopener noreferrer">↗</a></span>
            ) : (
              <span className="qbadge">Queued for the registry</span>
            )}
            {registry && <a href={`${chain.explorerUrl}/account/${registry}`} target="_blank" rel="noopener noreferrer" className="mono text-link block text-xs break-all">{registry} ↗</a>}
          </dd>
        </div>
        {state.history.length > 0 && (
          <div>
            <dt>History</dt>
            <dd>
              <ol className="owner-history">
                {state.history.map((item, index) => (
                  <li key={`${item.owner}-${index}`}><Link href={`/profile/${item.owner}`} className="mono">{short(item.owner)}</Link> <span className="text-muted">· {item.via === "join" ? "joined" : "received"} {new Date(item.since).toLocaleDateString()}</span></li>
                ))}
              </ol>
            </dd>
          </div>
        )}
        {state.transfer?.status === "accepted" && state.transfer.onChain && (
          <div>
            <dt>Last transfer</dt>
            <dd>{short(state.transfer.from)} → {short(state.transfer.to)} · {state.transfer.onChain.status === "confirmed" && state.transfer.onChain.txHash ? <a href={`${chain.explorerUrl}/tx/${state.transfer.onChain.txHash}`} target="_blank" rel="noopener noreferrer" className="text-link">on-chain ↗</a> : "being recorded on-chain"}</dd>
          </div>
        )}
      </dl>

      {open && (
        <div className="notice mt-4">
          <strong>Offered to {short(open.to)}</strong> until {new Date(open.expiresAt).toLocaleDateString()}. Nothing changes until they accept.
          {isOwner && (
            <div className="button-row mt-3">
              <button type="button" className="button button--secondary button--small" onClick={() => void navigator.clipboard?.writeText(link).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); })}>{copied ? "Copied ✓" : "Copy link for the recipient"}</button>
              <button type="button" className="button button--secondary button--small" onClick={() => void cancel()} disabled={busy}>Cancel offer</button>
            </div>
          )}
        </div>
      )}

      {isOwner && !open && (
        <form className="transfer-form" onSubmit={(event) => { event.preventDefault(); void offer(); }}>
          <label>
            Transfer this node to another wallet
            <input value={to} onChange={(event) => setTo(event.target.value)} placeholder="0x… recipient wallet" spellCheck={false} />
          </label>
          <button type="submit" className="button button--secondary" disabled={busy || !isAddress(to.trim()) || to.trim().toLowerCase() === state.owner}>{busy ? "Confirm in wallet…" : "Offer node"}</button>
          <p className="text-xs text-muted">
            Selling or gifting the device? You sign an offer, the recipient signs to accept. Rewards already earned stay with you; new
            rewards go to them. The node keeps its ID, name, history, and blue tick.
          </p>
        </form>
      )}
      {error && <p className="notice notice--warn mt-3" role="alert">{error}</p>}
    </section>
  );
}

/** The recipient's side: review the offered node and accept it with a signature. */
export function AcceptTransfer({ nodeId }: { nodeId: string }) {
  const wallet = useWallet();
  const { state, load } = useTransferState(nodeId);
  const [node, setNode] = useState<{ name: string; avatar: string; verified: boolean; sensors: { sensor: string }[]; city: string | null; country: string | null; rewardUnits: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    void fetch(`/api/nodes/${nodeId}`).then(async (response) => response.ok && setNode(await response.json()));
  }, [nodeId]);
  if (!state || !node) return <div className="app-skeleton"><div /><div /></div>;
  const offer = state.transfer;
  const me = wallet.address?.toLowerCase() ?? null;

  async function accept() {
    if (!offer || !wallet.address) return;
    setBusy(true);
    setError(null);
    try {
      const signature = await personalSign(acceptanceMessage(nodeId, offer.from, offer.to, offer.nonce), wallet.address);
      const response = await fetch(`/api/nodes/${nodeId}/transfer/accept`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signature }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? `Couldn't accept (HTTP ${response.status}).`);
      setDone(true);
      await load();
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card transfer-accept">
      <NodeBadge id={nodeId} name={node.name} avatar={node.avatar} verified={node.verified} size={56} />
      <p className="text-sm text-muted">{node.sensors.map((item) => item.sensor).join(" + ")} · {[node.city, node.country].filter(Boolean).join(", ") || "unknown location"}</p>
      {done || offer?.status === "accepted" ? (
        <>
          <h2>{done ? "It's yours" : "This transfer is complete"}</h2>
          <p>{node.name} now belongs to {short(offer!.to)}. New rewards go to that wallet. The on-chain registry is updated by the relayer.</p>
          <Link href={`/nodes/${nodeId}`} className="button button--primary">Open {node.name}</Link>
        </>
      ) : !offer || offer.status !== "offered" ? (
        <>
          <h2>No open offer</h2>
          <p>{offer?.status === "expired" ? "The offer expired." : offer?.status === "cancelled" ? "The owner cancelled the offer." : "This node isn't being offered right now."} Ask the owner to offer it to your wallet.</p>
        </>
      ) : !me ? (
        <>
          <h2>{short(offer.from)} is offering you this node</h2>
          <p>Connect the wallet it was offered to ({short(offer.to)}) to accept.</p>
          <button type="button" className="button button--primary" onClick={() => void wallet.connect()}>Connect wallet</button>
        </>
      ) : me !== offer.to ? (
        <>
          <h2>This offer is for another wallet</h2>
          <p>It was offered to {short(offer.to)}; you&apos;re connected as {short(me)}.</p>
        </>
      ) : (
        <>
          <h2>{short(offer.from)} is offering you this node</h2>
          <ul className="rules">
            <li>The node, its name, history, and blue tick come with it.</li>
            <li>Rewards it already earned stay with the previous owner; new rewards come to you.</li>
            <li>You sign to accept. It&apos;s free; the network records the change on-chain for you.</li>
          </ul>
          <p className="text-xs text-muted">Offer expires {new Date(offer.expiresAt).toLocaleString()}.</p>
          <button type="button" className="button button--primary" onClick={() => void accept()} disabled={busy}>{busy ? "Confirm in wallet…" : `Accept ${node.name}`}</button>
        </>
      )}
      {error && <p className="notice notice--warn" role="alert">{error}</p>}
    </section>
  );
}
