"use client";

import Link from "@/app/i18n/Link";
import { useEffect, useState } from "react";
import { FLAG_LABEL, flag, QualityBadge, short } from "@/app/components/explorer/Explorer";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { useWallet } from "@/app/providers/Web3Providers";
import type { LiveAnchor } from "@/app/lib/live";
import { formatReward } from "@/app/lib/rewards";

type Upload = {
  hash: string;
  ts: string;
  nodeId: string;
  name: string;
  avatar: string;
  verified: boolean;
  owner: string | null;
  city: string | null;
  country: string | null;
  countryCode: string | null;
  firmware: string | null;
  valid: boolean;
  reward: number | null;
  readings: { sensor: string; gpio: number; adcRaw: number; adcPinMv: number; flag: string }[];
  batch: (LiveAnchor & { leafIndex: number; proof: { sibling: string; right: boolean }[]; proofValid: boolean }) | null;
};

export function UploadView({ hash }: { hash: string }) {
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { chain } = useWallet();

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`/api/network/uploads/${hash}`, { cache: "no-store" });
        const data = (await response.json()) as Upload | { error: string };
        if (!response.ok || "error" in data) throw new Error("error" in data ? data.error : "Unavailable");
        if (active) setUpload(data);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Upload unavailable.");
      }
    };
    void load();
    // Until the upload is sealed, check again so the batch and proof appear without a reload.
    const timer = window.setInterval(() => void load(), 15_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [hash]);

  if (error && !upload) return <div className="card"><p className="explorer-panel__error">{error}</p></div>;
  if (!upload) return <p className="text-muted">Loading upload…</p>;
  const batch = upload.batch;
  const txHref = batch?.txHash && (batch.chainId === null || batch.chainId === chain.chainId) ? `${chain.explorerUrl}/tx/${batch.txHash}` : null;

  return (
    <div className="grid gap-4">
      <section className="card">
        <h3 className="m-0">Overview</h3>
        <dl className="kv">
          <div><dt>Upload hash</dt><dd className="mono break-all">{upload.hash}</dd></div>
          <div><dt>Status</dt><dd><QualityBadge upload={{ valid: upload.valid, flags: upload.readings.map((reading) => reading.flag as never) }} /></dd></div>
          <div><dt>Received</dt><dd>{new Date(upload.ts).toLocaleString()}</dd></div>
          <div><dt>Node</dt><dd><NodeBadge id={upload.nodeId} name={upload.name} avatar={upload.avatar} verified={upload.verified} /></dd></div>
          <div><dt>Wallet</dt><dd>{upload.owner ? <Link href={`/profile/${upload.owner}`} className="mono text-link">{short(upload.owner)}</Link> : "—"}</dd></div>
          <div><dt>Location</dt><dd>{flag(upload.countryCode)} {[upload.city, upload.country].filter(Boolean).join(", ") || "—"}</dd></div>
          <div><dt>Firmware</dt><dd className="mono">{upload.firmware ?? "—"}</dd></div>
          <div><dt>Reward</dt><dd>{upload.reward === null ? "—" : `${formatReward(upload.reward)} tROINT`}</dd></div>
          <div><dt>Signature</dt><dd>P-256 device signature, verified on arrival. The hash is SHA-256 of the exact signed body.</dd></div>
        </dl>
      </section>

      <section className="card">
        <h3 className="m-0">Readings</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Sensor</th><th>GPIO</th><th>Raw ADC</th><th>Pin voltage</th><th>Quality</th></tr></thead>
            <tbody>
              {upload.readings.map((reading) => (
                <tr key={reading.gpio}>
                  <td>{reading.sensor}</td>
                  <td>{reading.gpio}</td>
                  <td>{reading.adcRaw}</td>
                  <td>{reading.adcPinMv} mV</td>
                  <td>{FLAG_LABEL[reading.flag] ?? reading.flag}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3 className="m-0">On-chain proof</h3>
        {!batch ? (
          <p className="mt-2 text-sm">Not sealed yet. Uploads are sealed into a Merkle batch every few minutes; this page updates on its own.</p>
        ) : (
          <>
            <dl className="kv">
              <div><dt>Merkle root</dt><dd className="mono break-all">{batch.root}</dd></div>
              <div><dt>Batch</dt><dd><Link href={`/explorer/batches/${batch.id}`} className="text-link">Leaf {batch.leafIndex + 1} of {batch.uploads.toLocaleString()}</Link> · sealed {new Date(batch.createdAt).toLocaleString()}</dd></div>
              <div>
                <dt>Transaction</dt>
                <dd>
                  {txHref ? (
                    <>
                      <a href={txHref} target="_blank" rel="noopener noreferrer" className="mono text-link break-all">{batch.txHash} ↗</a>
                      <span className="block text-sm text-muted">{batch.status === "confirmed" ? `In block #${batch.blockNumber?.toLocaleString()}` : "Sent, waiting for a block"} · <Link href={`/explorer/batches/${batch.id}`} className="text-link">check on-chain</Link></span>
                    </>
                  ) : batch.txHash ? (
                    <span className="mono break-all">{batch.txHash} (chain {batch.chainId})</span>
                  ) : batch.status === "awaiting-key" ? (
                    "Sealed and queued; sent from the anchor wallet oldest first."
                  ) : (
                    "Submission failed; it will be retried."
                  )}
                </dd>
              </div>
              <div><dt>Inclusion proof</dt><dd>{batch.proofValid ? <span className="qbadge" data-ok="true">Verified against the root</span> : <span className="qbadge">Does not verify</span>}</dd></div>
            </dl>
            <details className="chart__table mt-3">
              <summary>Proof path ({batch.proof.length} steps)</summary>
              <ol className="proof">
                {batch.proof.map((step, index) => (
                  <li key={index}><span className="text-muted">{step.right ? "hash(node ‖ sibling)" : "hash(sibling ‖ node)"}</span> <code className="break-all">{step.sibling}</code></li>
                ))}
              </ol>
              <p className="text-xs">SHA-256 at each step, starting from the upload hash. The last result must equal the Merkle root.</p>
            </details>
          </>
        )}
      </section>
    </div>
  );
}
