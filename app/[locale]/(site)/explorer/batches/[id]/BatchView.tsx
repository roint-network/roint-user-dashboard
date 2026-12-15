"use client";

import Link from "@/app/i18n/Link";
import { useCallback, useEffect, useState } from "react";
import { AnchorStatus, chainLinks } from "@/app/components/explorer/OnChain";
import type { LiveAnchor } from "@/app/lib/live";
import { useWallet } from "@/app/providers/Web3Providers";

type OnChain = {
  checkedAt: string;
  sameChain: boolean;
  found: boolean;
  mined: boolean;
  blockNumber: number | null;
  from: string | null;
  to: string | null;
  expectedData: string;
  decodedData: string | null;
  matches: boolean;
};
type Batch = {
  anchor: LiveAnchor;
  firstTs: string;
  lastTs: string;
  onChain: OnChain | null;
  ipfs: string | null;
  uploads: { index: number; hash: string; ts: string; nodeId: string; valid: boolean }[];
  page: { offset: number; size: number; more: boolean };
};

export function BatchView({ id }: { id: string }) {
  const { chain } = useWallet();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [offset, setOffset] = useState(0);

  const load = useCallback(async () => {
    setChecking(true);
    try {
      const response = await fetch(`/api/network/anchors/${id}?offset=${offset}`, { cache: "no-store" });
      const data = (await response.json()) as Batch & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Not found.");
      setBatch(data);
      setError(null);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Not found.");
    } finally {
      setChecking(false);
    }
  }, [id, offset]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    // Keep checking until the transaction is mined.
    const timer = window.setInterval(() => {
      if (batch?.anchor.status !== "confirmed") void load();
    }, 15_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [load, batch?.anchor.status]);

  if (error && !batch) return <div className="card"><p className="explorer-panel__error">{error}</p></div>;
  if (!batch) return <p className="text-muted">Loading…</p>;
  const { anchor, onChain } = batch;
  const links = chainLinks(anchor, chain.explorerUrl, chain.chainId);
  const isDataset = anchor.kind === "dataset";
  const isModel = anchor.kind === "model";
  const rpcCheck = anchor.txHash
    ? `curl -s -X POST ${chain.rpcUrl} -H 'content-type: application/json' \\\n  --data '{"jsonrpc":"2.0","id":1,"method":"eth_getTransactionByHash","params":["${anchor.txHash}"]}' \\\n  | jq -r .result.input | xxd -r -p; echo`
    : null;

  return (
    <div className="grid gap-4">
      <header className="page-head pt-2">
        <p className="eyebrow">{isDataset ? "Open dataset commitment" : isModel ? "AI module commitment" : "Upload batch commitment"}</p>
        <h1 className="text-3xl">{isDataset ? `Dataset ${anchor.dataset?.day}` : isModel ? `Model ${anchor.model?.id} ${anchor.model?.version}` : `Batch of ${anchor.uploads.toLocaleString()} uploads`}</h1>
        {isModel && <p className="mt-2 text-sm">The SHA-256 fingerprint of this module&apos;s exact method and parameters. Its model card at <a className="text-link" href={`/v1/models/${anchor.model?.id}`}>/v1/models/{anchor.model?.id}</a> shows the same fingerprint.</p>}
      </header>

      <section className={`verify-banner${onChain?.matches && onChain.mined ? " verify-banner--ok" : ""}`} role="status">
        {onChain?.matches && onChain.mined ? (
          <>
            <b>✓ Verified on {chain.name}</b>
            <span>The transaction in block #{onChain.blockNumber?.toLocaleString()} carries exactly this {isDataset ? "dataset hash" : "Merkle root"}. Checked live {new Date(onChain.checkedAt).toLocaleTimeString()}.</span>
          </>
        ) : onChain?.found ? (
          <>
            <b>{onChain.matches ? "Sent, waiting for a block…" : "✗ The transaction data doesn't match"}</b>
            <span>{onChain.matches ? "It is checked again every 15 seconds." : "This should never happen; please report it."}</span>
          </>
        ) : anchor.txHash ? (
          <>
            <b>Transaction sent; the RPC doesn&apos;t return it yet</b>
            <span>{onChain && !onChain.sameChain ? `It was sent on chain ${anchor.chainId}, not the network's current chain.` : "Checking again shortly."}</span>
          </>
        ) : (
          <>
            <b>Sealed, queued for the chain</b>
            <span>{anchor.error ? `Last attempt: ${anchor.error}` : "It is sent from the anchor wallet as soon as one is configured, oldest first."}</span>
          </>
        )}
        <button type="button" className="button button--secondary button--small" onClick={() => void load()} disabled={checking}>{checking ? "Checking…" : "Check again"}</button>
      </section>

      <section className="card">
        <dl className="kv">
          <div><dt>Status</dt><dd><AnchorStatus anchor={anchor} /></dd></div>
          <div><dt>{isDataset ? "Dataset SHA-256" : "Merkle root"}</dt><dd className="mono break-all">{anchor.root}</dd></div>
          {isDataset && anchor.dataset && (
            <div><dt>File</dt><dd><a href={`/api/network/datasets/${anchor.dataset.day}`} className="text-link" download>roint-{anchor.dataset.day}.csv</a> · {anchor.dataset.rows.toLocaleString()} readings · {anchor.dataset.bytes.toLocaleString()} bytes</dd></div>
          )}
          {isDataset && anchor.dataset?.cid && (
            <div><dt>IPFS</dt><dd><a href={batch.ipfs ?? "#"} target="_blank" rel="noopener noreferrer" className="mono text-link break-all">{anchor.dataset.cid} ↗</a><span className="block text-xs text-muted">The same file by content address, from any IPFS gateway; the CID is also in the transaction.</span></dd></div>
          )}
          <div><dt>Covers</dt><dd>{new Date(batch.firstTs).toLocaleString()} – {new Date(batch.lastTs).toLocaleString()}</dd></div>
          <div><dt>Sealed</dt><dd>{new Date(anchor.createdAt).toLocaleString()}</dd></div>
          <div><dt>Transaction</dt><dd>{links ? <a href={links.tx} target="_blank" rel="noopener noreferrer" className="mono text-link break-all">{anchor.txHash} ↗</a> : anchor.txHash ? <span className="mono break-all">{anchor.txHash}</span> : "Not sent yet"}</dd></div>
          <div><dt>Block</dt><dd>{links?.block ? <a href={links.block} target="_blank" rel="noopener noreferrer" className="text-link">#{anchor.blockNumber?.toLocaleString()} ↗</a> : "—"}{anchor.blockTime ? ` · ${new Date(anchor.blockTime).toLocaleString()}` : ""}</dd></div>
          <div><dt>From (anchor wallet)</dt><dd>{anchor.from ? <a href={`${chain.explorerUrl}/account/${anchor.from}`} target="_blank" rel="noopener noreferrer" className="mono text-link break-all">{anchor.from} ↗</a> : "—"}</dd></div>
          <div><dt>Transaction data</dt><dd className="mono break-all">{onChain?.decodedData ?? onChain?.expectedData ?? (isDataset ? `ROINT-DATASET:v1:${anchor.dataset?.day}:${anchor.root}` : `ROINT-ANCHOR:v1:${anchor.root}`)}</dd></div>
        </dl>
      </section>

      {rpcCheck && (
        <section className="card">
          <h3 className="m-0">Check it yourself</h3>
          <p className="mt-1 text-sm">Ask any {chain.name} RPC for the transaction and decode its data; it must read exactly as above.{isDataset ? " Then download the CSV and compare its sha256sum." : " Each upload page shows the Merkle path from its hash to this root."}</p>
          <pre className="code-block">{rpcCheck}</pre>
        </section>
      )}

      {!isDataset && (
        <section className="card">
          <div className="card-head">
            <h3 className="m-0">Uploads in this batch</h3>
            <span className="text-sm text-muted">leaf order = Merkle order</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>#</th><th>Upload hash</th><th>Node</th><th>Received</th><th>Quality</th></tr></thead>
              <tbody>
                {batch.uploads.map((item) => (
                  <tr key={item.hash}>
                    <td>{item.index + 1}</td>
                    <td><Link href={`/explorer/uploads/${item.hash}`} className="mono text-link">{item.hash.slice(0, 18)}…</Link></td>
                    <td><Link href={`/nodes/${item.nodeId}`} className="mono">{item.nodeId}</Link></td>
                    <td>{new Date(item.ts).toLocaleString()}</td>
                    <td><span className="qbadge" data-ok={item.valid}>{item.valid ? "Valid" : "Flagged"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="button-row mt-4">
            {batch.page.offset > 0 && <button type="button" className="button button--secondary button--small" onClick={() => setOffset(Math.max(0, offset - batch.page.size))}>← Previous</button>}
            {batch.page.more && <button type="button" className="button button--secondary button--small" onClick={() => setOffset(offset + batch.page.size)}>Next →</button>}
          </div>
        </section>
      )}
    </div>
  );
}
