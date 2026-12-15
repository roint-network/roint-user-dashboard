"use client";

import Link from "@/app/i18n/Link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/app/components/app/AppShell";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { SessionRunner, StatusBadge, type PublicSession } from "@/app/components/samples/SessionViews";
import { LATEST_NODE_FIRMWARE } from "@/app/lib/node-serial";
import { canRecordSamples, cancelMessage, customLabel, labelsFor, MIN_SESSION_FIRMWARE, NODE_PURPOSES, purposeMessage, sessionMessage, type NodePurpose, type SensorName, type SessionKind } from "@/app/lib/sessions";
import { compareFirmware } from "@/app/lib/settings";
import { useWallet, getProvider } from "@/app/providers/Web3Providers";

function utf8Hex(text: string): string {
  return `0x${[...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function sign(message: string, address: string): Promise<string> {
  if (!getProvider()) throw new Error("No wallet found in this browser.");
  return (await getProvider()!.request({ method: "personal_sign", params: [utf8Hex(message), address] })) as string;
}

function friendly(error: unknown) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return /reject|denied/i.test(message) ? "You cancelled the signature in your wallet." : message;
}

/** Owner control to switch a node between environment monitoring, sample collection, or both. */
export function PurposeEditor({ nodeId, purpose, onChange }: { nodeId: string; purpose: NodePurpose; onChange?: (purpose: NodePurpose) => void }) {
  const wallet = useWallet();
  const [busy, setBusy] = useState<NodePurpose | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function choose(next: NodePurpose) {
    if (next === purpose || !wallet.address) return;
    setBusy(next);
    setError(null);
    try {
      const issuedAt = new Date().toISOString();
      const signature = await sign(purposeMessage(nodeId, next, issuedAt), wallet.address);
      const response = await fetch(`/api/nodes/${nodeId}/purpose`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ purpose: next, issuedAt, signature }) });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error ?? "Couldn't change it.");
      onChange?.(next);
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(null);
    }
  }
  return (
    <div>
      <div className="purpose-grid" role="radiogroup" aria-label="What this node is for">
        {NODE_PURPOSES.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={purpose === item.id} disabled={busy !== null} onClick={() => void choose(item.id)}>
            <b>{item.title}{busy === item.id ? " · confirm in wallet…" : ""}</b>
            <span>{item.detail}</span>
          </button>
        ))}
      </div>
      {error && <p className="notice notice--warn mt-2" role="alert">{error}</p>}
    </div>
  );
}

type Node = NonNullable<ReturnType<typeof useApp>["profile"]>["nodes"][number];

function Requirement({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <li data-ok={ok}><i aria-hidden="true">{ok ? "✓" : "○"}</i><span>{children}</span></li>;
}

/** The Samples page: pick a node, calibrate it once, then record named samples. */
export function SamplesPage() {
  const { profile } = useApp();
  const wallet = useWallet();
  const [selected, setSelected] = useState<string | null>(null);
  const [purposes, setPurposes] = useState<Record<string, NodePurpose>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [history, setHistory] = useState<PublicSession[]>([]);
  const [label, setLabel] = useState("");
  const [customName, setCustomName] = useState("");
  const [variant, setVariant] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState(0);

  const nodes = useMemo(() => profile?.nodes ?? [], [profile]);
  const node: Node | undefined = nodes.find((item) => item.id === selected) ?? nodes.find((item) => canRecordSamples(item.purpose)) ?? nodes[0];
  const purpose = node ? purposes[node.id] ?? node.purpose : "environment";

  const loadHistory = useCallback(async (nodeId: string) => {
    const response = await fetch(`/api/sessions?node=${nodeId}&limit=20`, { cache: "no-store" }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as { sessions?: PublicSession[] } | null;
    const sessions = data?.sessions ?? [];
    setHistory(sessions);
    const live = sessions.find((item) => item.status === "waiting" || item.status === "running");
    if (live) setRunning(live.id);
  }, []);
  useEffect(() => {
    if (!node) return;
    const first = window.setTimeout(() => void loadHistory(node.id), 0);
    return () => window.clearTimeout(first);
  }, [node, loadHistory, historyKey]);

  if (!profile) return null;
  if (nodes.length === 0) {
    return <section className="card"><p className="m-0">Add a node first. <Link href="/app/add" className="text-link">Add node →</Link></p></section>;
  }
  if (!node) return null;

  const sensors = node.sensors.map((item) => item.sensor as SensorName);
  const offered = labelsFor(sensors);
  const calibratedBlank = history.some((item) => item.kind === "blank" && item.status === "calibrated") || node.calibrated.blank;
  const calibratedReference = history.some((item) => item.kind === "reference" && item.status === "calibrated") || node.calibrated.reference;
  const calibrated = calibratedBlank && calibratedReference;
  const firmwareOk = compareFirmware(node.firmware, MIN_SESSION_FIRMWARE) >= 0;
  const steady = node.restartsRecent < 2;
  const purposeOk = canRecordSamples(purpose);
  const ready = purposeOk && firmwareOk && node.online && steady && node.status !== "suspended";
  // The first thing stopping a session right now, in plain words.
  const blocker = !purposeOk
    ? "Set this node's purpose to Sample collection or Both."
    : !firmwareOk
      ? `Update the firmware to ${LATEST_NODE_FIRMWARE} first.`
      : !node.online
        ? `${node.name} is offline. Power it on and wait for it to upload.`
        : !steady
          ? `${node.name} keeps restarting (${node.restartsRecent} times in 5 minutes${node.lastResetReason ? `, last reason: ${node.lastResetReason}` : ""}). A session needs about 4 minutes of steady running.${compareFirmware(node.firmware, LATEST_NODE_FIRMWARE) < 0 ? ` Firmware before ${LATEST_NODE_FIRMWARE} has a bug that crashes the node after an upload: update it over USB (Add node → A node I already have).` : ""}`
          : node.status === "suspended"
            ? "This node is suspended."
            : null;
  const custom = label === "custom" ? customLabel(customName) : null;
  const sampleChosen = label !== "" && (label !== "custom" || custom !== null);

  async function start(kind: SessionKind) {
    if (!wallet.address || !node) return;
    const chosen = kind === "blank" ? "blank" : kind === "reference" ? "reference-ethanol" : label === "custom" ? custom?.id ?? "" : label;
    if (kind === "sample" && !chosen) return setError(label === "custom" ? "Type a sample name (2–40 characters)." : "Choose what you're sampling.");
    setBusy(true);
    setError(null);
    try {
      const issuedAt = new Date().toISOString();
      const signature = await sign(sessionMessage(node.id, kind, chosen, issuedAt), wallet.address);
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId: node.id, kind, label: chosen, variant: kind === "sample" ? variant : undefined, notes, issuedAt, signature }),
      });
      const result = (await response.json()) as { session?: PublicSession; error?: string };
      if (!response.ok || !result.session) throw new Error(result.error ?? `Couldn't start (HTTP ${response.status}).`);
      setRunning(result.session.id);
      setVariant("");
      setNotes("");
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    if (!wallet.address) return;
    setBusy(true);
    setError(null);
    try {
      const issuedAt = new Date().toISOString();
      const signature = await sign(cancelMessage(id, issuedAt), wallet.address);
      const response = await fetch(`/api/sessions/${id}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ issuedAt, signature }) });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error ?? "Couldn't cancel it.");
      setRunning(null);
      setHistoryKey((key) => key + 1);
    } catch (problem) {
      setError(friendly(problem));
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { title: "Blank", done: calibratedBlank },
    { title: "Ethanol reference", done: calibratedReference },
    { title: "Your samples", done: false },
  ];
  const current = !calibratedBlank ? 0 : !calibratedReference ? 1 : 2;

  return (
    <div className="grid gap-4">
      {nodes.length > 1 && (
        <div className="node-picker" role="tablist" aria-label="Node">
          {nodes.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={item.id === node.id} onClick={() => { setSelected(item.id); setRunning(null); }}>
              <NodeBadge id={item.id} name={item.name} avatar={item.avatar} verified={item.verified} online={item.online} size={28} href={false} />
              <small>{NODE_PURPOSES.find((entry) => entry.id === (purposes[item.id] ?? item.purpose))?.title}</small>
            </button>
          ))}
        </div>
      )}

      {running ? (
        <SessionRunner
          id={running}
          onDone={() => setHistoryKey((key) => key + 1)}
          slowPickup={
            <p className="notice notice--warn mt-4 mb-0">
              Not picked up yet. A node picks sessions up with its next upload, about every 10 seconds, so this usually means it&apos;s offline or restarting.{" "}
              <Link href={`/nodes/${node.id}`} className="text-link">Check {node.name}&apos;s run history →</Link>
            </p>
          }
          actions={
            <>
              <button type="button" className="button button--secondary" disabled={busy} onClick={() => void cancel(running)}>{busy ? "Confirm in wallet…" : "Cancel session"}</button>
              <button type="button" className="button button--secondary" onClick={() => setRunning(null)}>Back to samples</button>
            </>
          }
        />
      ) : !purposeOk ? (
        <section className="card">
          <h3 className="m-0">{node.name} is set to environment monitoring</h3>
          <p className="mt-2 text-sm">To record samples with it, choose Sample collection or Both. Environment uploads continue with Both.</p>
          <div className="mt-4"><PurposeEditor nodeId={node.id} purpose={purpose} onChange={(next) => setPurposes((value) => ({ ...value, [node.id]: next }))} /></div>
        </section>
      ) : (
        <div className="explorer__grid">
          <div className="grid min-w-0 gap-4">
            <ol className="sample-steps" aria-label="Sample collection steps">
              {steps.map((step, index) => (
                <li key={step.title} data-state={step.done ? "done" : index === current ? "current" : "todo"}>
                  <i aria-hidden="true">{step.done ? "✓" : index + 1}</i>
                  <span>{step.title}</span>
                </li>
              ))}
            </ol>

            {blocker && (
              <p className="notice notice--warn m-0" role="status">
                <strong>Can&apos;t record right now.</strong> {blocker}{" "}
                {!firmwareOk || (!steady && compareFirmware(node.firmware, LATEST_NODE_FIRMWARE) < 0) ? <Link href="/app/add" className="text-link">Update firmware →</Link> : !steady || !node.online ? <Link href={`/nodes/${node.id}`} className="text-link">Run history →</Link> : null}
              </p>
            )}

            <section className="card">
              <div className="card-head">
                <h3 className="m-0">Calibrate once</h3>
                {calibrated && <span className="badge badge--live">Calibrated</span>}
              </div>
              <p className="mt-1 text-sm">
                Two short reference recordings make your node comparable with every other board, and let the network reject fakes. Do the blank first. Each takes about 4 minutes.
              </p>
              <div className="calib-grid">
                <div data-done={calibratedBlank} data-current={current === 0}>
                  <b>{calibratedBlank ? "✓ " : "1 · "}Blank</b>
                  <span>A rinsed, empty jar or a cup of plain water. It should give no response.</span>
                  <button type="button" className={`button button--small ${current === 0 ? "button--primary" : "button--secondary"}`} disabled={!ready || busy} onClick={() => void start("blank")}>{calibratedBlank ? "Record again" : "Record blank"}</button>
                </div>
                <div data-done={calibratedReference} data-current={current === 1}>
                  <b>{calibratedReference ? "✓ " : "2 · "}Ethanol reference</b>
                  <span>A capful of vodka (or 40% ethanol). Calibrates your sensors&apos; sensitivity.</span>
                  <button type="button" className={`button button--small ${current === 1 ? "button--primary" : "button--secondary"}`} disabled={!ready || busy || !calibratedBlank} onClick={() => void start("reference")}>{calibratedReference ? "Record again" : "Record reference"}</button>
                </div>
              </div>
            </section>

            <section className="card" data-locked={!calibrated}>
              <div className="card-head">
                <h3 className="m-0">Record a sample</h3>
                {!calibrated && <span className="badge">Unlocks after calibration</span>}
              </div>
              <form className="sample-form" onSubmit={(event) => { event.preventDefault(); void start("sample"); }}>
                <label>
                  What are you sampling?
                  <select value={label} onChange={(event) => setLabel(event.target.value)}>
                    <option value="">Choose…</option>
                    {[...new Set(offered.map((item) => item.group))].map((group) => (
                      <optgroup key={group} label={group}>
                        {offered.filter((item) => item.group === group).map((item) => (
                          <option key={item.id} value={item.id}>{item.name}{item.best === "weak" ? " (weak response with your sensors)" : ""}</option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="custom">Something else: type a name…</option>
                  </select>
                </label>
                {label === "custom" && (
                  <label>
                    Sample name
                    <input value={customName} onChange={(event) => setCustomName(event.target.value)} maxLength={40} placeholder="e.g. Rakshi, Khukri Rum, turmeric" autoFocus />
                    <small className={customName && !custom ? "text-warn" : "text-muted"}>
                      {customName && !custom ? "Use 2–40 letters, numbers, spaces, or . , ' & ( ) % / -" : "Your own names are welcome. We can't yet say whether MQ sensors can tell it apart, so its result stays unverified until others record it too."}
                    </small>
                  </label>
                )}
                <label>Brand or variant (optional)<input value={variant} onChange={(event) => setVariant(event.target.value)} maxLength={80} placeholder="e.g. 40% vol, brand name" /></label>
                <label>Notes (optional)<input value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={280} placeholder="Room, temperature, anything unusual" /></label>
                <button type="submit" className="button button--primary" disabled={!ready || busy || !calibrated || !sampleChosen}>
                  {busy ? "Confirm in wallet…" : !calibrated ? "Calibrate first" : "Start recording"}
                </button>
                {!calibrated && <p className="m-0 text-sm text-muted">Finish the blank and the ethanol reference above; then this unlocks.</p>}
              </form>
              <p className="mt-3 text-xs text-muted">The list shows what your sensors can sense. Fresh milk and plain water aren&apos;t in it: MQ sensors can&apos;t tell them from clean air.</p>
            </section>
            {error && <p className="notice notice--warn" role="alert">{error}</p>}
          </div>
          <div className="grid min-w-0 gap-4">
            <section className="card">
              <h3 className="m-0">Ready to record?</h3>
              <ul className="requirements">
                <Requirement ok={purposeOk}>Purpose includes sample collection</Requirement>
                <Requirement ok={firmwareOk}>Firmware {MIN_SESSION_FIRMWARE}+ {firmwareOk ? "" : <Link href="/app/add" className="text-link">(update to {LATEST_NODE_FIRMWARE})</Link>}</Requirement>
                <Requirement ok={node.online}>Node online</Requirement>
                <Requirement ok={steady}>Running steadily (no restarts in 5 min)</Requirement>
                <Requirement ok={calibrated}>Calibrated (blank + ethanol)</Requirement>
              </ul>
              <p className="mt-3 text-xs text-muted">The node picks a session up with its next upload; no USB needed. Its environment uploads pause for the ~4 minutes of recording.</p>
            </section>
            <section className="card">
              <h3 className="m-0">How a recording is checked</h3>
              <ol className="rules">
                <li><b>Clean air (60 s)</b>: sample closed and away.</li>
                <li><b>Sample (45 s)</b>: hold it open ~2 cm from the sensors.</li>
                <li><b>Recovery (120 s)</b>: take it away; the sensors settle.</li>
              </ol>
              <p className="mt-2 text-xs text-muted">
                The node signs the whole recording with its chip key and a one-time session code, so it can&apos;t be faked or reused. The network then checks it really happened (a steady start, a real rise and a recovery, clearly above your blank, recorded in real time) and scales it by your ethanol reference.{" "}
                <Link href="/docs/sample-sessions" className="text-link">How samples are validated →</Link>
              </p>
            </section>
          </div>
        </div>
      )}

      <section className="card">
        <div className="card-head"><h3 className="m-0">Sessions</h3><span className="text-sm text-muted">{node.name}</span></div>
        {history.length === 0 ? <p className="mt-2 text-sm text-muted">No sessions yet.</p> : (
          <div className="table-wrap">
            <table className="data-table data-table--compact">
              <thead><tr><th>Sample</th><th>Kind</th><th>When</th><th>Status</th><th /></tr></thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td><b className="text-ink">{item.labelName}</b>{item.variant ? <small className="text-muted"> · {item.variant}</small> : null}</td>
                    <td>{item.kind}</td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td><Link href={`/explorer/sessions/${item.id}`} className="text-link">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
