"use client";

import Link from "@/app/i18n/Link";
import { useEffect, useState } from "react";
import type { LiveAnchor } from "@/app/lib/live";
import { useWallet } from "@/app/providers/Web3Providers";

export type ChainStatus = {
  chain: { name: string; chainId: number; currency: string; explorerUrl: string };
  network: "testnet" | "mainnet";
  anchoringEnabled: boolean;
  intervalMinutes: number;
  wallet: { address: string; balance: string | null; needsFunds: boolean; faucetUrl: string | null } | null;
  latestBlock: number | null;
  counts: { confirmed: number; submitted: number; waiting: number };
  lastConfirmed: { blockNumber: number | null; blockTime: string | null; txHash: string | null } | null;
};

type Dataset = { day: string; sha256: string; rows: number; bytes: number; download: string; cid: string | null; ipfs: string | null; anchor: LiveAnchor | null };

function sameChain(anchor: LiveAnchor, chainId: number) {
  return anchor.chainId === null || anchor.chainId === chainId;
}

/** Links for one commitment on the chain explorer (Subscan): transaction and block. */
export function chainLinks(anchor: LiveAnchor, explorerUrl: string, chainId: number) {
  if (!anchor.txHash || !sameChain(anchor, chainId)) return null;
  return {
    tx: `${explorerUrl}/tx/${anchor.txHash}`,
    block: anchor.blockNumber !== null ? `${explorerUrl}/block/${anchor.blockNumber}` : null,
  };
}

/** Where a commitment stands: confirmed in a block, sent, or waiting to be sent. */
export function AnchorStatus({ anchor, compact = false }: { anchor: LiveAnchor; compact?: boolean }) {
  const { chain } = useWallet();
  const links = chainLinks(anchor, chain.explorerUrl, chain.chainId);
  if (anchor.status === "confirmed" && links) {
    return (
      <a href={links.tx} target="_blank" rel="noopener noreferrer" className="qbadge" data-ok="true" title={`Transaction ${anchor.txHash}`}>
        {compact ? "On-chain ↗" : `Block #${anchor.blockNumber?.toLocaleString()} ↗`}
      </a>
    );
  }
  if (anchor.status === "submitted" && links) {
    return <a href={links.tx} target="_blank" rel="noopener noreferrer" className="qbadge" data-state="sent" title={anchor.txHash ?? ""}>Sent · confirming ↗</a>;
  }
  if (anchor.txHash && !links) return <span className="qbadge" data-ok="true" title={anchor.txHash}>On chain {anchor.chainId}</span>;
  return <span className="qbadge" title={anchor.error ?? undefined}>{anchor.status === "failed" ? "Retrying" : "Sealed · queued"}</span>;
}

export function useChainStatus(reloadKey: unknown) {
  const [status, setStatus] = useState<ChainStatus | null>(null);
  useEffect(() => {
    let active = true;
    void fetch("/api/network/chain", { cache: "no-store" })
      .then((response) => response.json() as Promise<ChainStatus>)
      .then((data) => active && "chain" in data && setStatus(data))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [reloadKey]);
  return status;
}

/** The anchor wallet and counts, with the Subscan account link where every commitment can be seen. */
export function ChainPanel({ status }: { status: ChainStatus | null }) {
  if (!status) return <section className="card"><p className="m-0 text-sm text-muted">Loading chain status…</p></section>;
  const { chain, wallet, counts } = status;
  return (
    <section className="chain-panel">
      <div className="chain-panel__head">
        <div>
          <p className="eyebrow m-0">{status.network === "mainnet" ? "Mainnet" : "Testnet"} · chain {chain.chainId}</p>
          <h3>{chain.name}</h3>
        </div>
        {status.latestBlock !== null && (
          <a href={`${chain.explorerUrl}/block/${status.latestBlock}`} target="_blank" rel="noopener noreferrer" className="chain-panel__block">
            <span className="live-pill" data-state="live"><i />Latest block</span>
            <b>#{status.latestBlock.toLocaleString()} ↗</b>
          </a>
        )}
      </div>
      <dl className="chain-panel__stats">
        <div><dt>Confirmed on-chain</dt><dd>{counts.confirmed.toLocaleString()}</dd></div>
        <div><dt>Sent, confirming</dt><dd>{counts.submitted.toLocaleString()}</dd></div>
        <div><dt>Sealed, queued</dt><dd>{counts.waiting.toLocaleString()}</dd></div>
        <div><dt>Sealing interval</dt><dd>{status.anchoringEnabled ? `${status.intervalMinutes} min` : "Paused"}</dd></div>
      </dl>
      {!wallet ? (
        <p className="notice notice--warn m-0">
          <strong>No anchor wallet is configured on this server yet.</strong> Batches are sealed and queued; they are sent to {chain.name} as soon as
          the operator sets <code>ROINT_ANCHOR_PRIVATE_KEY</code>, oldest first.
        </p>
      ) : null}
      {wallet ? (
        <div className="chain-panel__wallet">
          <div className="min-w-0">
            <span>Anchor wallet: every commitment is a transaction from this address</span>
            <a href={`${chain.explorerUrl}/account/${wallet.address}`} target="_blank" rel="noopener noreferrer" className="mono text-link">{wallet.address} ↗</a>
          </div>
          <span className="chain-panel__balance">{wallet.balance === null ? "—" : Number(wallet.balance).toFixed(4)} {chain.currency}</span>
        </div>
      ) : null}
      {wallet?.needsFunds ? (
        <p className="notice notice--warn m-0">
          <strong>The anchor wallet needs {chain.currency} to pay for transactions.</strong> {counts.waiting} sealed commitment{counts.waiting === 1 ? " is" : "s are"} queued
          and will be sent automatically, oldest first, once it&apos;s funded.{wallet.faucetUrl && <> <a href={wallet.faucetUrl} target="_blank" rel="noopener noreferrer" className="text-link">Get test tokens ↗</a></>}
        </p>
      ) : null}
    </section>
  );
}

const STEPS = [
  ["Signed at the source", "Each upload is signed by the node's own P-256 key, which never leaves the chip."],
  ["Hashed", "The network stores the SHA-256 of the exact signed bytes: the upload hash."],
  ["Sealed", "Every few minutes, all new upload hashes become one Merkle root."],
  ["On-chain", "The root is the data of a 0-value transaction on Peaq. It can't be changed afterwards."],
] as const;

export function ProofSteps() {
  return (
    <ol className="proof-steps">
      {STEPS.map(([title, detail], index) => (
        <li key={title}><i>{index + 1}</i><b>{title}</b><span>{detail}</span></li>
      ))}
    </ol>
  );
}

function bytes(value: number) {
  return value > 1_000_000 ? `${(value / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(value / 1000))} KB`;
}

export function DatasetsCard({ reloadKey }: { reloadKey: unknown }) {
  const [datasets, setDatasets] = useState<Dataset[] | null>(null);
  useEffect(() => {
    let active = true;
    void fetch("/api/network/datasets", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ datasets?: Dataset[] }>)
      .then((data) => active && setDatasets(data.datasets ?? []))
      .catch(() => active && setDatasets([]));
    return () => {
      active = false;
    };
  }, [reloadKey]);
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Open data · daily files</h3>
        <span className="text-sm text-muted">CSV (on-chain hash) and Parquet · data CC BY 4.0</span>
      </div>
      <p className="mt-1 text-sm">
        After each UTC day ends, all of its readings are published as one CSV. Its SHA-256 goes on-chain, so anyone can
        download the file and check it wasn&apos;t changed: <code>sha256sum roint-DAY.csv</code> must equal the value in the transaction.
      </p>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Day (UTC)</th><th>Readings</th><th>Size</th><th>SHA-256</th><th>IPFS</th><th>On-chain</th><th /></tr></thead>
          <tbody>
            {datasets?.map((item) => (
              <tr key={item.day}>
                <td><b className="text-ink">{item.day}</b></td>
                <td>{item.rows.toLocaleString()}</td>
                <td>{bytes(item.bytes)}</td>
                <td className="mono" title={item.sha256}>{item.sha256.slice(0, 16)}…</td>
                <td>{item.ipfs ? <a href={item.ipfs} target="_blank" rel="noopener noreferrer" className="mono text-link" title={item.cid ?? ""}>{item.cid!.slice(0, 10)}… ↗</a> : <span className="text-muted">—</span>}</td>
                <td>{item.anchor ? <span className="inline-flex items-center gap-2"><AnchorStatus anchor={item.anchor} compact /><Link href={`/explorer/batches/${item.anchor.id}`} className="text-link text-sm">Proof</Link></span> : "—"}</td>
                <td className="whitespace-nowrap">
                  <a href={item.download} className="text-link" download>CSV</a>
                  {" · "}<a href={`/v1/datasets/${item.day}?format=parquet`} className="text-link" download>Parquet</a>
                  {" · "}<a href={`/v1/datasets/${item.day}/card`} className="text-link" target="_blank" rel="noopener noreferrer">Data card</a>
                </td>
              </tr>
            ))}
            {datasets?.length === 0 && <tr><td colSpan={7} className="text-muted">The first file is published after the first full UTC day of data.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** "4:46 PM – 5:15 PM" today; with the date otherwise, and on both ends when the span crosses midnight. */
function span(fromIso: string, toIso: string): string {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  const time = (date: Date) => date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const day = (date: Date) => date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const today = new Date().toDateString();
  if (from.toDateString() !== to.toDateString()) return `${day(from)} ${time(from)} – ${day(to)} ${time(to)}`;
  return from.toDateString() === today ? `${time(from)} – ${time(to)}` : `${day(from)}, ${time(from)} – ${time(to)}`;
}

export function CommitmentsTable({ anchors, now, ago }: { anchors: LiveAnchor[]; now: number; ago: (iso: string, now: number) => string }) {
  const { chain } = useWallet();
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th>Commitment</th><th>Covers</th><th>Root / hash</th><th>Sealed</th><th>Status</th><th>Block</th><th>Transaction</th></tr></thead>
        <tbody>
          {anchors.map((anchor) => {
            const links = chainLinks(anchor, chain.explorerUrl, chain.chainId);
            return (
              <tr key={anchor.id}>
                <td><Link href={`/explorer/batches/${anchor.id}`} className="text-link">{anchor.kind === "dataset" ? `Dataset ${anchor.dataset?.day}` : anchor.kind === "model" ? `Model ${anchor.model?.id} ${anchor.model?.version}` : `Batch of ${anchor.uploads.toLocaleString()}`}</Link></td>
                <td>{anchor.kind === "dataset" ? `${anchor.dataset?.rows.toLocaleString()} readings` : anchor.kind === "model" ? "AI module fingerprint" : span(anchor.firstTs, anchor.lastTs)}</td>
                <td className="mono" title={anchor.root}>{anchor.root.slice(0, 14)}…</td>
                <td title={new Date(anchor.createdAt).toLocaleString()}>{ago(anchor.createdAt, now)} ago</td>
                <td><AnchorStatus anchor={anchor} compact /></td>
                <td>{links?.block ? <a href={links.block} target="_blank" rel="noopener noreferrer" className="text-link">#{anchor.blockNumber?.toLocaleString()} ↗</a> : "—"}</td>
                <td>{links ? <a href={links.tx} target="_blank" rel="noopener noreferrer" className="mono text-link">{anchor.txHash!.slice(0, 10)}…{anchor.txHash!.slice(-4)} ↗</a> : "—"}</td>
              </tr>
            );
          })}
          {anchors.length === 0 && <tr><td colSpan={7} className="text-muted">Nothing sealed yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

type RewardEpoch = { number: number; root: string; total: string; wallets: number; dataHash: string; status: string; txHash: string | null; blockNumber: number | null; activatesAt: string | null; createdAt: string };

/** The deployed contracts, each linked to its page on the block explorer. */
export function ContractsCard() {
  const { chain } = useWallet();
  const rows = [
    ["NodeRegistry", chain.registryAddress, "Each node's chip key and owner. The contract checks the chip's P-256 signature and the owner's wallet signature itself."],
    ["tROINT token", chain.tokenAddress, "The test reward (ERC-20, capped). Only the reward distributor can create it."],
    ["RewardDistributor", chain.distributorAddress, "Holds the daily reward roots; owners claim their tROINT here with a Merkle proof."],
  ] as const;
  if (!rows.some(([, address]) => address)) return null;
  return (
    <section className="card">
      <div className="card-head"><h3 className="m-0">Contracts</h3><span className="text-sm text-muted">{chain.name} · open source</span></div>
      <ul className="contract-list">
        {rows.map(([name, address, detail]) => (
          <li key={name}>
            <div className="min-w-0"><b>{name}</b><span>{detail}</span></div>
            {address ? <a className="mono text-link" href={`${chain.explorerUrl}/account/${address}`} target="_blank" rel="noopener noreferrer">{address.slice(0, 8)}…{address.slice(-6)} ↗</a> : <span className="text-muted text-sm">not deployed</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every published reward root: who could claim how much, provable against the chain. */
export function RewardRootsCard({ reloadKey }: { reloadKey: unknown }) {
  const { chain } = useWallet();
  const [epochs, setEpochs] = useState<RewardEpoch[] | null>(null);
  useEffect(() => {
    let active = true;
    void fetch("/api/rewards/epochs", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ epochs?: RewardEpoch[] }>)
      .then((data) => active && setEpochs(data.epochs ?? []))
      .catch(() => active && setEpochs([]));
    return () => {
      active = false;
    };
  }, [reloadKey]);
  if (!chain.distributorAddress) return null;
  return (
    <section className="card">
      <div className="card-head"><h3 className="m-0">Reward roots</h3><span className="text-sm text-muted">daily · claimable 10 min after publishing</span></div>
      <p className="mt-1 text-sm">
        Once a day every wallet&apos;s total earned tROINT becomes one Merkle root on the reward contract. Each list is public: rebuild the tree from it and compare the root and data hash with the transaction.
      </p>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Root</th><th>Wallets</th><th>Total (tROINT)</th><th>Claimable from</th><th>On-chain</th><th /></tr></thead>
          <tbody>
            {epochs?.map((epoch) => (
              <tr key={epoch.number}>
                <td><b className="text-ink">#{epoch.number}</b> <span className="mono text-muted" title={epoch.root}>{epoch.root.slice(0, 12)}…</span></td>
                <td>{epoch.wallets.toLocaleString()}</td>
                <td className="mono">{(Number(BigInt(epoch.total) / BigInt(10) ** BigInt(12)) / 1e6).toLocaleString(undefined, { maximumFractionDigits: 4 })}</td>
                <td>{epoch.activatesAt ? new Date(epoch.activatesAt).toLocaleString() : "—"}</td>
                <td>{epoch.txHash ? <a className="qbadge" data-ok={epoch.status === "confirmed"} href={`${chain.explorerUrl}/tx/${epoch.txHash}`} target="_blank" rel="noopener noreferrer">{epoch.status === "confirmed" ? `Block #${epoch.blockNumber?.toLocaleString()} ↗` : "Sent ↗"}</a> : <span className="qbadge">{epoch.status === "failed" ? "Retrying" : "Queued"}</span>}</td>
                <td><a className="text-link" href={`/api/rewards/epochs/${epoch.number}?format=csv`} download>List (CSV)</a></td>
              </tr>
            ))}
            {epochs?.length === 0 && <tr><td colSpan={6} className="text-muted">The first root is published as soon as any wallet has earned tROINT.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
