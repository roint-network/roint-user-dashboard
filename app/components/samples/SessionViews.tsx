"use client";

import Link from "@/app/i18n/Link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { flag } from "@/app/components/explorer/Explorer";
import { responseSeries, type Check, type ChannelFeatures, type SessionResult } from "@/app/lib/sessions";

export type PublicSession = {
  id: string;
  nodeId: string;
  owner: string;
  kind: "sample" | "blank" | "reference";
  label: string;
  labelName: string;
  variant: string | null;
  notes: string | null;
  protocol: { baselineS: number; exposureS: number; recoveryS: number; intervalMs: number };
  status: "waiting" | "running" | "unverified" | "calibrated" | "rejected" | "expired" | "failed";
  createdAt: string;
  expiresAt: string;
  startedAt: string | null;
  startReceivedAt: string | null;
  finishedAt: string | null;
  firmware: string | null;
  city: string | null;
  country: string | null;
  countryCode: string | null;
  failure: string | null;
  dataHash: string | null;
  result: SessionResult | null;
  channels?: { sensor: string; gpio: number; raw: number[]; mv: number[] }[];
};

export const STATUS_TEXT: Record<PublicSession["status"], string> = {
  waiting: "Waiting for the node",
  running: "Recording",
  unverified: "Passed checks · awaiting label evidence",
  calibrated: "Calibration saved",
  rejected: "Didn't pass the checks",
  expired: "Expired",
  failed: "Not delivered",
};

export function StatusBadge({ status }: { status: PublicSession["status"] }) {
  const tone = status === "unverified" || status === "calibrated" ? "ok" : status === "rejected" || status === "failed" || status === "expired" ? "bad" : "busy";
  return <span className="session-status" data-tone={tone}>{STATUS_TEXT[status]}</span>;
}

/** Polls a session (and the server's clock, so phase timing never depends on the browser's clock). */
export function useSession(id: string | null) {
  const [session, setSession] = useState<PublicSession | null>(null);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer = 0;
    const load = async () => {
      const response = await fetch(`/api/sessions/${id}`, { cache: "no-store" }).catch(() => null);
      const data = (await response?.json().catch(() => null)) as { session?: PublicSession; serverTime?: string } | null;
      if (!active || !data?.session) return;
      setSession(data.session);
      if (data.serverTime) setOffset(Date.parse(data.serverTime) - Date.now());
      if (data.session.status === "waiting" || data.session.status === "running") timer = window.setTimeout(() => void load(), 1500);
    };
    void load();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id]);
  return { session, offset };
}

/** The guided recording: tells the person exactly what to do in each phase. */
export function SessionRunner({ id, onDone, actions, slowPickup }: {
  id: string;
  onDone?: (session: PublicSession) => void;
  /** Controls shown under the countdown, e.g. Cancel. */
  actions?: ReactNode;
  /** Shown when the node hasn't picked the session up after 30 s. */
  slowPickup?: ReactNode;
}) {
  const { session, offset } = useSession(id);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() + offset), 250);
    return () => window.clearInterval(timer);
  }, [offset]);
  // Report the finished session once, even if the parent re-renders with a new callback.
  const reported = useRef<string | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (!session || session.status === "waiting" || session.status === "running" || reported.current === session.id) return;
    reported.current = session.id;
    doneRef.current?.(session);
  }, [session]);
  if (!session || !now) return <div className="app-skeleton"><div /></div>;
  if (session.status !== "waiting" && session.status !== "running") return <SessionResultView session={session} />;

  const { baselineS, exposureS, recoveryS } = session.protocol;
  const total = baselineS + exposureS + recoveryS;
  const what = session.kind === "blank" ? "the blank (clean water or an empty, rinsed jar)" : session.kind === "reference" ? "the ethanol reference (vodka or 40% ethanol)" : `the ${session.labelName.toLowerCase()}`;
  let phase: { key: string; title: string; detail: string; left: number; span: number } ;
  if (session.status === "waiting") {
    const left = Math.max(0, Math.round((Date.parse(session.expiresAt) - now) / 1000));
    phase = { key: "waiting", title: "Waiting for your node…", detail: `It picks the session up with its next upload (within about 10 seconds). Get ${what} ready, but keep it away from the node for now.`, left, span: 600 };
  } else {
    const elapsed = (now - Date.parse(session.startReceivedAt ?? session.createdAt)) / 1000;
    if (elapsed < baselineS) phase = { key: "baseline", title: "Clean air: keep everything away", detail: "The node is measuring the air around it. Keep the sample covered and at least 1 m away, and don't breathe on the sensors.", left: baselineS - elapsed, span: baselineS };
    else if (elapsed < baselineS + exposureS) phase = { key: "exposure", title: `Now: hold ${what} about 2 cm from the sensors`, detail: "Open it and hold it steady just below the sensors. Don't touch them or blow on them.", left: baselineS + exposureS - elapsed, span: exposureS };
    else if (elapsed < total) phase = { key: "recovery", title: "Take it away and close it", detail: "Move the sample at least 1 m away. The node watches the sensors return to clean air.", left: total - elapsed, span: recoveryS };
    else phase = { key: "sending", title: "Sending the recording…", detail: "The node signs the whole recording with its key and sends it. Checking it takes a moment.", left: 0, span: 1 };
  }
  const progress = session.status === "running" ? Math.min(1, (now - Date.parse(session.startReceivedAt ?? session.createdAt)) / 1000 / total) : 0;
  return (
    <section className="session-runner" data-phase={phase.key} aria-live="polite">
      <div className="session-runner__phases" aria-hidden="true">
        {[["baseline", baselineS, "Clean air"], ["exposure", exposureS, "Sample"], ["recovery", recoveryS, "Recovery"]].map(([key, seconds, label]) => (
          <span key={key as string} style={{ flexGrow: seconds as number }} data-current={phase.key === key}>{label}</span>
        ))}
        <i style={{ left: `${progress * 100}%` }} />
      </div>
      <p className="eyebrow m-0">{session.labelName}{session.variant ? ` · ${session.variant}` : ""}</p>
      <h2>{phase.title}</h2>
      <p>{phase.detail}</p>
      {phase.key !== "sending" && <p className="session-runner__count">{Math.ceil(phase.left)}<small> s</small></p>}
      {session.status === "waiting" && now - Date.parse(session.createdAt) > 30_000 && slowPickup}
      {actions && <div className="button-row mt-4">{actions}</div>}
    </section>
  );
}

const PHASE_COLORS = { baseline: "var(--subtle)", exposure: "color-mix(in srgb, var(--chart-1) 14%, transparent)", recovery: "transparent" };

/** Response (R0/Rs − 1) per sensor with the three phases shaded. */
export function SessionChart({ session }: { session: PublicSession }) {
  const series = useMemo(() => {
    const baselineEnd = Math.round((session.protocol.baselineS * 1000) / session.protocol.intervalMs);
    return (session.channels ?? []).map((channel) => ({ sensor: channel.sensor, values: responseSeries(channel.mv, baselineEnd).response }));
  }, [session]);
  const [hover, setHover] = useState<number | null>(null);
  if (series.length === 0 || series[0]!.values.length < 2) return <p className="chart__empty">No recording.</p>;
  const W = 720, H = 240, L = 48, R = 12, T = 12, B = 28;
  const n = series[0]!.values.length;
  const max = Math.max(0.1, ...series.flatMap((item) => item.values)) * 1.1;
  const min = Math.min(0, ...series.flatMap((item) => item.values));
  const x = (i: number) => L + (i / (n - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const perS = 1000 / session.protocol.intervalMs;
  const bEnd = session.protocol.baselineS * perS;
  const eEnd = bEnd + session.protocol.exposureS * perS;
  const colors: Record<string, string> = { "MQ-3": "var(--chart-1)", "MQ-135": "var(--chart-2)" };
  return (
    <figure className="chart" aria-label="Sensor response during the session">
      <figcaption className="chart__legend">
        {series.map((item) => <span key={item.sensor}><i style={{ background: colors[item.sensor] }} />{item.sensor}</span>)}
        <span className="text-muted">response = R0/Rs − 1 (0 = clean air)</span>
      </figcaption>
      <div className="chart__plot">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Sensor response"
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const at = ((((event.clientX - box.left) / box.width) * W - L) / (W - L - R)) * (n - 1);
            setHover(at < 0 || at > n - 1 ? null : Math.round(at));
          }}
          onPointerLeave={() => setHover(null)}
        >
          <rect x={x(0)} y={T} width={x(bEnd) - x(0)} height={H - T - B} fill={PHASE_COLORS.baseline} />
          <rect x={x(bEnd)} y={T} width={x(eEnd) - x(bEnd)} height={H - T - B} fill={PHASE_COLORS.exposure} />
          <text x={(x(0) + x(bEnd)) / 2} y={T + 14} textAnchor="middle" className="chart__axis">clean air</text>
          <text x={(x(bEnd) + x(eEnd)) / 2} y={T + 14} textAnchor="middle" className="chart__axis">sample</text>
          <text x={(x(eEnd) + x(n - 1)) / 2} y={T + 14} textAnchor="middle" className="chart__axis">recovery</text>
          {[min, (min + max) / 2, max].map((tick) => (
            <g key={tick}>
              <line x1={L} x2={W - R} y1={y(tick)} y2={y(tick)} className="chart__grid" />
              <text x={L - 6} y={y(tick) + 4} textAnchor="end" className="chart__axis">{(tick * 100).toFixed(0)}%</text>
            </g>
          ))}
          <text x={L} y={H - 8} className="chart__axis">0 s</text>
          <text x={W - R} y={H - 8} textAnchor="end" className="chart__axis">{Math.round((n - 1) / perS)} s</text>
          {series.map((item) => (
            <polyline key={item.sensor} fill="none" stroke={colors[item.sensor]} strokeWidth="2" strokeLinejoin="round" points={item.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="chart__crosshair" />}
        </svg>
        {hover !== null && (
          <div className="chart__tooltip" style={{ left: `${(x(hover) / W) * 100}%` }} role="status">
            <strong>{(hover / perS).toFixed(0)} s</strong>
            {series.map((item) => <span key={item.sensor}><i style={{ background: colors[item.sensor] }} />{item.sensor}: {(item.values[hover]! * 100).toFixed(1)}%</span>)}
          </div>
        )}
      </div>
    </figure>
  );
}

function FeatureTable({ features, normalized, crossRatio }: { features: ChannelFeatures[]; normalized: SessionResult["normalized"]; crossRatio: number | null }) {
  return (
    <div className="table-wrap">
      <table className="data-table data-table--compact">
        <thead><tr><th>Sensor</th><th>Peak</th><th>vs your reference</th><th>Rise (90%)</th><th>Recovery (50%)</th><th>Signal / noise</th></tr></thead>
        <tbody>
          {features.map((item) => (
            <tr key={item.sensor}>
              <td>{item.sensor}</td>
              <td>{(item.peak * 100).toFixed(1)}%</td>
              <td>{normalized.find((entry) => entry.sensor === item.sensor)?.relativePeak?.toFixed(2) ?? "—"}</td>
              <td>{item.riseT90 !== null ? `${item.riseT90} s` : "—"}</td>
              <td>{item.recoveryT50 !== null ? `${item.recoveryT50} s` : "—"}</td>
              <td>{item.snr}×</td>
            </tr>
          ))}
        </tbody>
      </table>
      {crossRatio !== null && <p className="text-xs text-muted mt-2">MQ-3 / MQ-135 response ratio: {crossRatio} (a selectivity fingerprint: alcohols excite MQ-3 more, smoke and ammonia MQ-135).</p>}
    </div>
  );
}

const GATES: Record<number, string> = { 1: "Gate 1 · Integrity", 2: "Gate 2 · Physics", 3: "Gate 3 · Normalization" };

export function ChecksList({ checks }: { checks: Check[] }) {
  return (
    <div className="gates">
      {[1, 2, 3].map((gate) => {
        const items = checks.filter((check) => check.gate === gate);
        if (items.length === 0) return null;
        return (
          <div key={gate}>
            <p className="gates__title">{items.every((check) => check.ok) ? "✓" : "✗"} {GATES[gate]}</p>
            <ul>
              {items.map((check) => <li key={check.id} data-ok={check.ok}><i aria-hidden="true">{check.ok ? "✓" : "✗"}</i>{check.detail}</li>)}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** A finished session: status, what to do next, the recording, and every check. */
export function SessionResultView({ session, showNode }: { session: PublicSession; showNode?: { name: string; avatar: string; verified: boolean } }) {
  return (
    <div className="grid gap-4">
      <section className="card session-result">
        <div className="card-head">
          <div>
            <p className="eyebrow m-0">{session.kind === "sample" ? "Sample" : session.kind === "blank" ? "Blank reference" : "Ethanol reference"} · {new Date(session.createdAt).toLocaleString()}</p>
            <h2>{session.labelName}{session.variant ? <small> · {session.variant}</small> : null}</h2>
          </div>
          <StatusBadge status={session.status} />
        </div>
        {showNode && <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-sm"><NodeBadge id={session.nodeId} name={showNode.name} avatar={showNode.avatar} verified={showNode.verified} size={24} /> {flag(session.countryCode)} {[session.city, session.country].filter(Boolean).join(", ")}</p>}
        {session.failure && <p className="notice notice--warn mt-3">{session.failure}</p>}
        {session.status === "unverified" && (
          <p className="notice mt-3">
            This recording is genuine and well-formed. Whether it really is {session.labelName.toLowerCase()} is decided by label evidence: how it compares with
            other people&apos;s independent recordings of the same thing. That arrives in the next release and will re-score this session automatically.
          </p>
        )}
        {session.status === "calibrated" && <p className="notice mt-3">Saved as this node&apos;s {session.kind === "blank" ? "blank" : "ethanol reference"}. Your samples are now compared against it.</p>}
        {session.notes && <p className="text-sm mt-3">Notes: {session.notes}</p>}
      </section>
      {session.channels && session.channels.length > 0 && (
        <section className="card">
          <h3 className="m-0">Recording</h3>
          <SessionChart session={session} />
        </section>
      )}
      {session.result && (
        <section className="card">
          <h3 className="m-0">Checks</h3>
          <ChecksList checks={session.result.checks} />
          <h3 className="mt-6 mb-0">Fingerprint</h3>
          <FeatureTable features={session.result.features} normalized={session.result.normalized} crossRatio={session.result.crossRatio} />
          {session.dataHash && <p className="text-xs text-muted mt-3">Signed by the node&apos;s key · SHA-256 of the recording <code>{session.dataHash.slice(0, 16)}…</code> · firmware {session.firmware}</p>}
        </section>
      )}
      <p className="text-sm"><Link href={`/explorer/sessions/${session.id}`} className="text-link">Public page for this session →</Link></p>
    </div>
  );
}
