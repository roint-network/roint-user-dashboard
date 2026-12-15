"use client";

import { UnusualAir } from "@/app/components/explorer/Anomalies";
import { Pager, usePaged } from "@/app/components/Pager";
import Link from "@/app/i18n/Link";
import { format } from "@/app/i18n/config";
import { useLocale, useMessages } from "@/app/i18n/client";
import en from "@/app/i18n/messages/en.json";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { NetworkHistory } from "@/app/api/network/history/route";
import type { NetworkStats } from "@/app/api/network/stats/route";
import { BarChart, HBarList } from "@/app/components/BarChart";
import { LineChart, SENSOR_COLORS } from "@/app/components/LineChart";
import { AnchorStatus, ChainPanel, CommitmentsTable, ContractsCard, DatasetsCard, ProofSteps, RewardRootsCard, useChainStatus } from "@/app/components/explorer/OnChain";
import { WorldMap } from "@/app/components/explorer/WorldMap";
import { NodeAvatar, NodeBadge, VerifiedTick } from "@/app/components/node/NodeAvatar";
import { useWallet } from "@/app/providers/Web3Providers";
import { bucketUploads, mergeNewest, type LiveAnchor, type LiveUpload } from "@/app/lib/live";
import { formatReward } from "@/app/lib/rewards";
import { useLiveStream, useNow, type LiveStatus } from "@/app/lib/use-live";

const FALLBACK_REFRESH_MS = 30_000;
/** Live stream events trigger a stats refresh, at most this often. */
const STATS_THROTTLE_MS = 4_000;
const LIVE_WINDOW_MIN = 10;
const BUCKET_MS = 20_000;
const BUCKETS = (LIVE_WINDOW_MIN * 60_000) / BUCKET_MS;
const MAX_UPLOADS = 600;

const COLOR_VALID = "var(--chart-1)";
const COLOR_FLAGGED = "var(--chart-flagged)";

export function short(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function ago(iso: string | null, now = Date.now()): string {
  if (!iso) return "never";
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`;
  return `${Math.round(seconds / 86400)}d`;
}

export function flag(code: string | null): string {
  return code && /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "";
}

export const FLAG_LABEL: Record<string, string> = {
  ok: "Valid",
  warming: "Warm-up",
  saturated: "Saturated",
  dead: "No signal",
  flatline: "Stuck",
  outdated: "Old firmware",
};

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const data = (await response.json()) as T | { error: string };
  if (!response.ok || (data && typeof data === "object" && "error" in data)) {
    throw new Error((data as { error?: string }).error ?? "Unavailable");
  }
  return data as T;
}

/** Network stats: loaded once, refreshed when the live stream reports activity (throttled), and every 30 s as a fallback. */
export function useNetworkStats() {
  const [stats, setStats] = useState<NetworkStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const last = useRef(0);
  const pending = useRef<number | null>(null);

  const load = useCallback(async () => {
    last.current = Date.now();
    try {
      setStats(await getJson<NetworkStats>("/api/network/stats"));
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Network stats are unavailable.");
    }
  }, []);

  const refresh = useCallback(() => {
    if (pending.current !== null) return;
    const wait = Math.max(0, last.current + STATS_THROTTLE_MS - Date.now());
    pending.current = window.setTimeout(() => {
      pending.current = null;
      void load();
    }, wait);
  }, [load]);

  useEffect(() => {
    // Deferred so the first render isn't blocked on the request.
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), FALLBACK_REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      if (pending.current !== null) window.clearTimeout(pending.current);
    };
  }, [load]);
  return { stats, error, refresh };
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 100},${28 - (value / max) * 24}`).join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}

export function KpiTiles({ stats }: { stats: NetworkStats | null }) {
  const t = useMessages()?.live ?? en.live;
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  const uploads = stats?.hourly.map((row) => row.uploads) ?? [];
  const total24 = stats?.hourly.reduce((sum, row) => sum + row.uploads, 0) ?? 0;
  const tiles = [
    { label: t.nodes, value: stats ? n(stats.nodes) : undefined, note: stats?.simulatedNodes ? `${(stats.nodes - stats.simulatedNodes).toLocaleString()} real · ${stats.simulatedNodes.toLocaleString()} simulated` : undefined },
    { label: t.onlineNow, value: stats ? n(stats.online) : undefined, live: true, note: stats?.simulatedOnline ? format(t.real, { count: n(stats.online - stats.simulatedOnline) }) : undefined },
    { label: t.contributors, value: stats ? n(stats.contributors) : undefined },
    { label: t.countries, value: stats ? n(stats.countries.length) : undefined },
    {
      label: t.validUploads,
      value: stats ? n(stats.validUploads24h) : undefined,
      note: stats && total24 ? format(t.share, { percent: Math.round((stats.validUploads24h / total24) * 100), total: n(total24) }) : undefined,
      spark: uploads,
    },
    { label: t.rewarded, value: stats ? formatReward(stats.rewardUnitsTotal) : undefined, note: stats?.simulatedRewardUnits ? `real wallets · +${formatReward(stats.simulatedRewardUnits)} simulated` : undefined },
  ];
  return (
    <dl className="metrics metrics--6">
      {tiles.map((tile) => (
        <div key={tile.label}>
          <dt>
            {tile.live && <i className="ex-dot" aria-hidden="true" />}
            {tile.label}
          </dt>
          <dd key={tile.value} className="tick">{tile.value ?? "…"}</dd>
          {tile.note && <small>{tile.note}</small>}
          {tile.spark && <Sparkline values={tile.spark} />}
        </div>
      ))}
    </dl>
  );
}

function Search() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ id: string; name: string; avatar: string; verified: boolean; owner: string; city: string | null; country: string | null; sensors: string[] }[]>([]);
  const timer = useRef<number | null>(null);
  const trimmed = query.trim().toLowerCase();
  const isHash = /^(0x)?[0-9a-f]{64}$/.test(trimmed);
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (trimmed.length < 2 || isHash) return;
    timer.current = window.setTimeout(async () => {
      const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`).catch(() => null);
      const data = (await response?.json().catch(() => null)) as { results?: typeof results } | null;
      setResults(data?.results ?? []);
    }, 250);
  }, [trimmed, isHash]);
  const visible = trimmed.length >= 2 && !isHash ? results : [];
  return (
    <div className="search">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search node name or ID, wallet, upload hash, city, or country"
        aria-label="Search the network"
      />
      {(visible.length > 0 || isHash) && (
        <ul className="search__results">
          {isHash && (
            <li>
              <Link href={`/explorer/uploads/${trimmed.replace(/^0x/, "")}`}>
                <span className="qbadge">Upload</span>
                <code className="truncate">{trimmed.replace(/^0x/, "")}</code>
                <span className="text-muted">Open →</span>
              </Link>
            </li>
          )}
          {visible.map((result) => (
            <li key={result.id}>
              <Link href={`/nodes/${result.id}`}>
                <span className="inline-flex items-center gap-2"><NodeAvatar avatar={result.avatar} nodeId={result.id} size={22} /><b>{result.name}</b>{result.verified && <VerifiedTick size={14} />}</span>
                <span>{[result.city, result.country].filter(Boolean).join(", ")}</span>
                <span className="text-muted">{short(result.owner)} · {result.sensors.join(" + ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const KIND_LABEL: Record<string, string> = { joined: "join", upload: "data", event: "smell", label: "label", anchor: "chain" };

export function ActivityFeed({ stats, limit = 14, className }: { stats: NetworkStats | null; limit?: number; className?: string }) {
  const now = useNow(5000);
  const names = useMemo(() => new Map(stats?.nodeList.map((node) => [node.id, node.name]) ?? []), [stats]);
  const t = useMessages()?.live ?? en.live;
  return (
    <section className={className ? `card ${className}` : "card"}>
      <div className="card-head">
        <h3 className="m-0">{t.activityTitle}</h3>
        <span className="inline-flex items-center gap-2 text-sm text-muted"><i className="ex-dot" aria-hidden="true" />{t.liveBadge}</span>
      </div>
      {stats && stats.activity.length === 0 && <p className="mt-3 text-sm text-muted">{t.noActivity}</p>}
      <ul className="feed">
        {stats?.activity.slice(0, limit).map((item, index) => (
          <li key={`${item.ts}-${index}`}>
            <span className={`feed__kind feed__kind--${item.kind}`}>{KIND_LABEL[item.kind]}</span>
            <span className="feed__text">
              {item.nodeId ? <Link href={`/nodes/${item.nodeId}`} className="feed__node">{names.get(item.nodeId) ?? item.nodeId.slice(0, 8)}</Link> : "Network"} {item.text}
            </span>
            <time className="text-muted">{ago(item.ts, now)}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}

function airCell(air: Record<string, { score: number }>) {
  const scores = Object.entries(air);
  if (scores.length === 0) return <span className="text-muted">—</span>;
  return scores.map(([sensor, value]) => (
    <span key={sensor} className="air-chip" data-level={value.score >= 90 ? "ok" : value.score >= 70 ? "mid" : "high"}>
      {sensor} {value.score}
    </span>
  ));
}

type NodeSort = "recent" | "rewards" | "uploads";

export function NodesTable({ stats, limit, controls = false }: { stats: NetworkStats; limit?: number; controls?: boolean }) {
  const [sort, setSort] = useState<NodeSort>("recent");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [origin, setOrigin] = useState<"all" | "real" | "simulated">("all");
  const now = useNow(5000);
  const rows = useMemo(() => {
    const list = stats.nodeList.filter((node) => (!onlineOnly || node.online) && (!verifiedOnly || node.verified) && (origin === "all" || (origin === "simulated") === node.simulated));
    if (sort === "rewards") list.sort((a, b) => b.rewardUnits - a.rewardUnits);
    if (sort === "uploads") list.sort((a, b) => b.validUploads - a.validUploads);
    return limit ? list.slice(0, limit) : list;
  }, [stats.nodeList, sort, onlineOnly, verifiedOnly, origin, limit]);
  const paged = usePaged(rows);
  const shown = controls ? paged.rows : rows;
  return (
    <>
      {controls && (
        <div className="toolbar-row">
          <div className="segmented" role="tablist" aria-label="Sort nodes">
            {(["recent", "rewards", "uploads"] as const).map((key) => (
              <button key={key} type="button" role="tab" aria-selected={sort === key} onClick={() => setSort(key)}>
                {key === "recent" ? "Last seen" : key === "rewards" ? "Rewards" : "Valid uploads"}
              </button>
            ))}
          </div>
          {stats.simulatedNodes > 0 && (
            <label className="table-toolbar__select">
              Show
              <select value={origin} onChange={(event) => setOrigin(event.target.value as typeof origin)}>
                <option value="all">All nodes</option>
                <option value="real">Real only ({stats.nodes - stats.simulatedNodes})</option>
                <option value="simulated">Simulated only ({stats.simulatedNodes})</option>
              </select>
            </label>
          )}
          <label className="check-inline"><input type="checkbox" checked={onlineOnly} onChange={(event) => setOnlineOnly(event.target.checked)} /> Online only</label>
          <label className="check-inline">
            <input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} /> <VerifiedTick size={15} /> Verified only
            <span className="text-muted">({stats.nodeList.filter((node) => node.verified).length})</span>
          </label>
        </div>
      )}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Node</th>
              <th>Location</th>
              <th>Sensors</th>
              <th>Wallet</th>
              <th>Air signal</th>
              <th>Valid uploads</th>
              <th>Rewards</th>
              <th>Last seen</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((node) => (
              <tr key={node.id}>
                <td>
                  <span className="inline-flex items-center gap-2">
                    <i className={node.online ? "dot dot--on" : "dot"} aria-label={node.online ? "online" : "offline"} />
                    <NodeBadge id={node.id} name={node.name} avatar={node.avatar} verified={node.verified} simulated={node.simulated} />
                  </span>
                  {node.status === "suspended" && <span className="badge badge--suspended ml-2">Suspended</span>}
                </td>
                <td>{flag(node.countryCode)} {[node.city, node.country].filter(Boolean).join(", ") || "—"}</td>
                <td>{node.sensors.join(" + ")}</td>
                <td><Link href={`/profile/${node.owner}`} className="mono">{short(node.owner)}</Link></td>
                <td>{airCell(node.air)}</td>
                <td>{node.validUploads.toLocaleString()}</td>
                <td>{formatReward(node.rewardUnits)}</td>
                <td>{ago(node.lastSeenAt, now)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={8} className="text-muted">No nodes match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {controls && rows.length > 10 && <Pager {...paged.pager} label="nodes" />}
    </>
  );
}

export function QualityBadge({ upload }: { upload: Pick<LiveUpload, "valid" | "flags"> }) {
  const reason = upload.flags.find((item) => item !== "ok");
  return <span className="qbadge" data-ok={upload.valid}>{upload.valid ? "Valid" : FLAG_LABEL[reason ?? ""] ?? "Flagged"}</span>;
}

function readingsText(upload: LiveUpload) {
  return upload.readings.map((reading) => `${reading.sensor} ${reading.adcRaw}`).join(" · ") || "—";
}

function StatusPill({ status }: { status: LiveStatus }) {
  const text = status === "live" ? "Live" : status === "connecting" ? "Connecting" : status === "unsupported" ? "Polling" : "Reconnecting";
  return <span className="live-pill" data-state={status}><i />{text}</span>;
}

function countdown(target: string | null, now: number) {
  if (!target) return null;
  const seconds = Math.round((new Date(target).getTime() - now) / 1000);
  if (seconds <= 0) return "on the next upload";
  return `in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type Batches = { anchors: LiveAnchor[]; total: number; pendingUploads: number; anchoringEnabled: boolean; intervalMinutes: number; nextDueAt: string | null };

function LiveStrip({ status, uploads, batches, now }: { status: LiveStatus; uploads: LiveUpload[]; batches: Batches | null; now: number }) {
  const { chain } = useWallet();
  const lastMinute = uploads.filter((upload) => now - new Date(upload.ts).getTime() < 60_000).length;
  const next = batches?.anchoringEnabled ? countdown(batches.nextDueAt, now) : null;
  return (
    <div className="live-strip" role="status" aria-live="polite">
      <StatusPill status={status} />
      <span><b>{lastMinute}</b> upload{lastMinute === 1 ? "" : "s"} in the last minute</span>
      <span>Last upload <b>{uploads[0] ? `${ago(uploads[0].ts, now)} ago` : "—"}</b></span>
      <span>Waiting to seal <b>{batches?.pendingUploads.toLocaleString() ?? "…"}</b></span>
      {batches && <span>Next batch <b>{batches.anchoringEnabled ? next ?? "after the first upload" : "paused"}</b></span>}
      <span className="live-strip__chain">{chain.name}</span>
    </div>
  );
}

const UPLOAD_ICON = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>;
const BLOCK_ICON = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></svg>;

function LatestUploads({ uploads, now, fresh, onAll }: { uploads: LiveUpload[]; now: number; fresh: Set<string>; onAll: () => void }) {
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Latest uploads</h3>
        <button type="button" className="text-link text-sm" onClick={onAll}>View all →</button>
      </div>
      {uploads.length === 0 && <p className="mt-3 text-sm text-muted">No uploads yet. They appear here the moment a node sends one.</p>}
      <ul className="blocks">
        {uploads.slice(0, 6).map((upload) => (
          <li key={upload.hash} className={fresh.has(upload.hash) ? "is-new" : undefined}>
            <span className="blocks__icon" aria-hidden="true">{UPLOAD_ICON}</span>
            <div className="min-w-0">
              <Link href={`/explorer/uploads/${upload.hash}`} className="mono text-link">{upload.hash.slice(0, 10)}…</Link>
              <span className="blocks__sub">
                <Link href={`/nodes/${upload.nodeId}`}>{upload.nodeName}</Link> · {flag(upload.countryCode)} {upload.city ?? "—"}
              </span>
            </div>
            <div className="blocks__end">
              <QualityBadge upload={upload} />
              <span className="blocks__sub">{readingsText(upload)} · {ago(upload.ts, now)}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LatestBatches({ batches, now, onAll }: { batches: Batches | null; now: number; onAll: () => void }) {
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Latest on-chain commitments</h3>
        <button type="button" className="text-link text-sm" onClick={onAll}>View all →</button>
      </div>
      {batches && batches.anchors.length === 0 && <p className="mt-3 text-sm text-muted">The first batch is sealed after the first uploads arrive.</p>}
      <ul className="blocks">
        {batches?.anchors.slice(0, 6).map((anchor) => (
          <li key={anchor.id}>
            <span className="blocks__icon blocks__icon--chain" aria-hidden="true">{BLOCK_ICON}</span>
            <div className="min-w-0">
              <Link href={`/explorer/batches/${anchor.id}`} className="mono text-link">{anchor.root.slice(0, 12)}…</Link>
              <span className="blocks__sub">{anchor.kind === "dataset" ? `dataset ${anchor.dataset?.day}` : anchor.kind === "model" ? `model ${anchor.model?.id} ${anchor.model?.version}` : `${anchor.uploads.toLocaleString()} uploads`} · {ago(anchor.createdAt, now)} ago</span>
            </div>
            <div className="blocks__end"><AnchorStatus anchor={anchor} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function UploadsTable({ uploads, now, fresh, node }: { uploads: LiveUpload[]; now: number; fresh: Set<string>; node?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Upload</th>
            <th>Age</th>
            {!node && <th>Node</th>}
            {!node && <th>Location</th>}
            <th>Readings (raw)</th>
            <th>Quality</th>
            <th>Reward</th>
            <th>Batch</th>
          </tr>
        </thead>
        <tbody>
          {uploads.map((upload) => (
            <tr key={upload.hash} className={fresh.has(upload.hash) ? "is-new" : undefined}>
              <td><Link href={`/explorer/uploads/${upload.hash}`} className="mono text-link">{upload.hash.slice(0, 14)}…</Link></td>
              <td title={new Date(upload.ts).toLocaleString()}>{ago(upload.ts, now)}</td>
              {!node && <td><NodeBadge id={upload.nodeId} name={upload.nodeName} avatar={upload.nodeAvatar} verified={upload.nodeVerified} simulated={upload.nodeSimulated} size={24} /></td>}
              {!node && <td>{flag(upload.countryCode)} {[upload.city, upload.country].filter(Boolean).join(", ") || "—"}</td>}
              <td>{readingsText(upload)}</td>
              <td><QualityBadge upload={upload} /></td>
              <td>{upload.reward === null ? "—" : upload.reward > 0 ? `+${formatReward(upload.reward)}` : "0"}</td>
              <td>{upload.sealed ? <span className="text-body">Sealed</span> : <span className="text-muted">Pending</span>}</td>
            </tr>
          ))}
          {uploads.length === 0 && (
            <tr><td colSpan={node ? 6 : 8} className="text-muted">No uploads yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Live uploads list: seeded from the API, then extended by the stream. Shared by the explorer and node pages. */
export function useLiveUploads(node?: string) {
  const [uploads, setUploads] = useState<LiveUpload[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [more, setMore] = useState(true);

  useEffect(() => {
    let active = true;
    const query = node ? `&node=${node}` : "";
    // Everything from the live window (for the charts), and at least the latest 50.
    void Promise.all([
      getJson<{ uploads: LiveUpload[] }>(`/api/network/uploads?minutes=${LIVE_WINDOW_MIN + 1}&limit=500${query}`),
      getJson<{ uploads: LiveUpload[] }>(`/api/network/uploads?limit=50${query}`),
    ])
      .then(([windowed, latest]) => {
        if (!active) return;
        const merged = mergeNewest(latest.uploads, [...windowed.uploads].reverse(), (item) => item.hash, MAX_UPLOADS);
        merged.sort((a, b) => b.ts.localeCompare(a.ts));
        setUploads(merged);
        setMore(latest.uploads.length === 50);
      })
      .catch(() => undefined)
      .finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [node]);

  const add = useCallback((upload: LiveUpload) => {
    setUploads((list) => mergeNewest(list, [upload], (item) => item.hash, MAX_UPLOADS));
    setFresh((set) => new Set(set).add(upload.hash));
    window.setTimeout(() => setFresh((set) => {
      const next = new Set(set);
      next.delete(upload.hash);
      return next;
    }), 2500);
  }, []);

  const sealUpTo = useCallback((anchor: LiveAnchor) => {
    setUploads((list) => list.map((upload) => (upload.ts <= anchor.lastTs ? { ...upload, sealed: true } : upload)));
  }, []);

  const loadOlder = useCallback(async () => {
    const oldest = uploads.at(-1);
    if (!oldest) return;
    const data = await getJson<{ uploads: LiveUpload[] }>(`/api/network/uploads?limit=50&before=${encodeURIComponent(oldest.ts)}${node ? `&node=${node}` : ""}`).catch(() => null);
    if (!data) return;
    setMore(data.uploads.length === 50);
    setUploads((list) => {
      const seen = new Set(list.map((item) => item.hash));
      return [...list, ...data.uploads.filter((item) => !seen.has(item.hash))];
    });
  }, [uploads, node]);

  return { uploads, fresh, loaded, more, add, sealUpTo, loadOlder };
}

/** Uploads per 20 s and the network's average raw signal, sliding over the last 10 minutes. */
export function LiveCharts({ uploads, now, title = "Live uploads" }: { uploads: LiveUpload[]; now: number; title?: string }) {
  const buckets = useMemo(() => bucketUploads(uploads, now, BUCKET_MS, BUCKETS), [uploads, now]);
  const sensors = useMemo(() => {
    const names = [...new Set(buckets.flatMap((bucket) => Object.keys(bucket.sensors)))];
    return names.sort((a, b) => (a === "MQ-135" ? -1 : b === "MQ-135" ? 1 : a.localeCompare(b)));
  }, [buckets]);
  return (
    <>
      <section className="card">
        <div className="card-head">
          <h3 className="m-0">{title} · last {LIVE_WINDOW_MIN} min</h3>
          <span className="text-sm text-muted">per 20 seconds, updates as uploads arrive</span>
        </div>
        <BarChart
          ariaLabel="Uploads per 20 seconds over the last 10 minutes, valid and flagged"
          xFormat="seconds"
          series={[{ name: "Valid", color: COLOR_VALID }, { name: "Flagged", color: COLOR_FLAGGED }]}
          data={buckets.map((bucket) => ({ t: bucket.t, values: [bucket.valid, bucket.flagged] }))}
        />
      </section>
      <section className="card">
        <div className="card-head">
          <h3 className="m-0">Live sensor signal · last {LIVE_WINDOW_MIN} min</h3>
          <span className="text-sm text-muted">average raw reading (0–4095), uncalibrated</span>
        </div>
        <LineChart
          label="Average raw sensor reading per 20 seconds over the last 10 minutes"
          series={sensors.map((sensor) => ({
            name: sensor,
            color: SENSOR_COLORS[sensor] ?? "var(--muted)",
            points: buckets
              .filter((bucket) => bucket.sensors[sensor])
              .map((bucket) => ({ t: bucket.t, v: Math.round(bucket.sensors[sensor]!.sum / bucket.sensors[sensor]!.n) })),
          }))}
        />
      </section>
    </>
  );
}

function HistoryCharts({ history, stats }: { history: NetworkHistory | null; stats: NetworkStats | null }) {
  const growthMax = Math.max(4, ...(history?.growth.map((row) => row.nodes) ?? [0]));
  return (
    <div className="chart-grid">
      <section className="card">
        <div className="card-head"><h3 className="m-0">Network growth</h3><span className="text-sm text-muted">nodes · 30 days</span></div>
        {history && (
          <LineChart
            label="Registered nodes at the end of each day, last 30 days"
            xFormat="date"
            yMax={growthMax}
            series={[{ name: "Nodes", color: COLOR_VALID, points: history.growth.map((row) => ({ t: row.t, v: row.nodes })) }]}
          />
        )}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="m-0">Uploads per day</h3><span className="text-sm text-muted">14 days</span></div>
        {history && (
          <BarChart
            ariaLabel="Valid and flagged uploads per day, last 14 days"
            xFormat="date"
            series={[{ name: "Valid", color: COLOR_VALID }, { name: "Flagged", color: COLOR_FLAGGED }]}
            data={history.daily.map((row) => ({ t: row.t, values: [row.valid, row.flagged] }))}
          />
        )}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="m-0">tROINT rewarded per day</h3><span className="text-sm text-muted">14 days</span></div>
        {history && (
          <BarChart
            ariaLabel="tROINT rewarded per day, last 14 days"
            xFormat="date"
            format={formatReward}
            series={[{ name: "tROINT", color: COLOR_VALID }]}
            data={history.rewards.map((row) => ({ t: row.t, values: [row.units] }))}
          />
        )}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="m-0">Reading quality</h3><span className="text-sm text-muted">24 hours</span></div>
        {history && (
          <HBarList
            empty="No readings in the last 24 hours."
            rows={history.quality.map((row) => ({ label: FLAG_LABEL[row.flag] ?? row.flag, value: row.readings }))}
          />
        )}
        <p className="mt-3 text-xs text-muted">Only valid readings earn rewards and train the smell model.</p>
      </section>
      <section className="card">
        <div className="card-head"><h3 className="m-0">Nodes by country</h3></div>
        {stats && (
          <HBarList
            empty="No located nodes yet."
            rows={stats.countries.slice(0, 8).map((row) => ({ label: `${flag(row.countryCode)} ${row.country}`, value: row.nodes }))}
          />
        )}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="m-0">Network signal · last hour</h3><span className="text-sm text-muted">per minute</span></div>
        <LineChart
          label="Average raw sensor reading per minute across the network"
          series={(stats?.series ?? []).map((item) => ({
            name: item.sensor,
            color: SENSOR_COLORS[item.sensor] ?? "var(--muted)",
            points: item.points.map((point) => ({ t: point.t, v: point.avg })),
          }))}
        />
      </section>
    </div>
  );
}

type SmellEvent = {
  id: string;
  nodeId: string;
  sensor: string;
  endedAt: string;
  durationS: number;
  peakRatio: number;
  prediction: { label: string; confidence: number } | null;
  label: { name: string } | null;
  city: string | null;
  country: string | null;
};

function EventsTab({ now }: { now: number }) {
  const [events, setEvents] = useState<SmellEvent[] | null>(null);
  const paged = usePaged(events ?? []);
  useEffect(() => {
    void getJson<{ events: SmellEvent[] }>("/api/events").then((data) => setEvents(data.events)).catch(() => setEvents([]));
  }, []);
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Smell events</h3>
        <Link href="/intelligence" className="text-sm text-link">How AI names them →</Link>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Smell</th><th>Source</th><th>Node</th><th>Location</th><th>Peak</th><th>Duration</th><th>Ended</th></tr></thead>
          <tbody>
            {paged.rows.map((event) => (
              <tr key={event.id}>
                <td><b className="text-ink">{event.label?.name ?? event.prediction?.label ?? "Unnamed"}</b></td>
                <td>{event.label ? "Owner label" : event.prediction ? `AI ${Math.round(event.prediction.confidence * 100)}%` : "Needs labels"}</td>
                <td><Link href={`/nodes/${event.nodeId}`} className="mono">{event.nodeId}</Link></td>
                <td>{[event.city, event.country].filter(Boolean).join(", ") || "—"}</td>
                <td>{event.sensor} ×{event.peakRatio.toFixed(2)}</td>
                <td>{event.durationS}s</td>
                <td>{ago(event.endedAt, now)} ago</td>
              </tr>
            ))}
            {events?.length === 0 && <tr><td colSpan={7} className="text-muted">No smell events detected yet.</td></tr>}
            {events === null && <tr><td colSpan={7} className="text-muted">Loading…</td></tr>}
          </tbody>
        </table>
      </div>
      {(events?.length ?? 0) > 10 && <Pager {...paged.pager} label="events" />}
    </section>
  );
}

function OnChainTab({ batches, now, reloadKey }: { batches: Batches | null; now: number; reloadKey: unknown }) {
  const status = useChainStatus(reloadKey);
  return (
    <>
      <ChainPanel status={status} />
      <section className="card">
        <h3 className="m-0">How each reading is proven</h3>
        <ProofSteps />
        <p className="mt-3 text-sm">Open any upload to see its Merkle inclusion proof, or any commitment below to check it against the chain live.</p>
      </section>
      <section className="card">
        <div className="card-head">
          <h3 className="m-0">Latest commitments</h3>
          <span className="text-sm text-muted">{batches ? `${batches.total.toLocaleString()} total · sealed every ${batches.intervalMinutes} min` : ""}</span>
        </div>
        {batches && <CommitmentsTable anchors={batches.anchors.slice(0, 10)} now={now} ago={ago} />}
        {batches && batches.total > 0 && (
          <Link href="/explorer/commitments" className="card-footer-link">
            View all {batches.total.toLocaleString()} commitments →
          </Link>
        )}
      </section>
      <DatasetsCard reloadKey={reloadKey} />
      <RewardRootsCard reloadKey={reloadKey} />
      <ContractsCard />
    </>
  );
}

type SessionSummary = { id: string; nodeId: string; kind: string; labelName: string; variant: string | null; status: "waiting" | "running" | "unverified" | "calibrated" | "rejected" | "expired" | "failed"; createdAt: string; city: string | null; country: string | null; countryCode: string | null; result: { features: { sensor: string; peak: number }[] } | null };

/** Recent sample sessions across the network: the open smell library as it grows. */
function SamplesTab({ now, names }: { now: number; names: Map<string, { name: string; avatar: string; verified: boolean }> }) {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
  const [kind, setKind] = useState<"sample" | "all">("sample");
  useEffect(() => {
    void getJson<{ sessions: SessionSummary[] }>("/api/sessions?limit=100").then((data) => setSessions(data.sessions)).catch(() => setSessions([]));
  }, []);
  const rows = (sessions ?? []).filter((item) => kind === "all" || item.kind === "sample");
  const paged = usePaged(rows);
  const passed = rows.filter((item) => item.status === "unverified" || item.status === "calibrated").length;
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Sample sessions</h3>
        <div className="segmented" role="tablist" aria-label="Kind">
          <button type="button" role="tab" aria-selected={kind === "sample"} onClick={() => setKind("sample")}>Samples</button>
          <button type="button" role="tab" aria-selected={kind === "all"} onClick={() => setKind("all")}>Incl. calibration</button>
        </div>
      </div>
      <p className="mt-1 text-sm">
        Guided recordings of named samples, signed by each node. {rows.length ? `${passed} of ${rows.length} passed the integrity, physics, and normalization checks.` : ""} Label evidence
        (comparing independent recordings of the same sample) arrives next.
      </p>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Sample</th><th>Node</th><th>Location</th><th>Peak</th><th>Status</th><th>When</th></tr></thead>
          <tbody>
            {paged.rows.map((item) => {
              const node = names.get(item.nodeId);
              const peak = Math.max(0, ...(item.result?.features.map((feature) => feature.peak) ?? [0]));
              return (
                <tr key={item.id}>
                  <td><Link href={`/explorer/sessions/${item.id}`} className="text-link">{item.labelName}</Link>{item.variant ? <small className="text-muted"> · {item.variant}</small> : null}</td>
                  <td>{node ? <NodeBadge id={item.nodeId} name={node.name} avatar={node.avatar} verified={node.verified} size={22} /> : <span className="mono">{item.nodeId.slice(0, 8)}</span>}</td>
                  <td>{flag(item.countryCode)} {[item.city, item.country].filter(Boolean).join(", ") || "—"}</td>
                  <td>{item.result ? `${(peak * 100).toFixed(0)}%` : "—"}</td>
                  <td><span className="session-status" data-tone={item.status === "unverified" || item.status === "calibrated" ? "ok" : "bad"}>{item.status === "unverified" ? "Passed checks" : item.status === "calibrated" ? "Calibration" : "Rejected"}</span></td>
                  <td>{ago(item.createdAt, now)} ago</td>
                </tr>
              );
            })}
            {sessions && rows.length === 0 && <tr><td colSpan={6} className="text-muted">No sample sessions yet. Owners record them from the app (Samples).</td></tr>}
            {!sessions && <tr><td colSpan={6} className="text-muted">Loading…</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length > 10 && <Pager {...paged.pager} label="sessions" />}
    </section>
  );
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "uploads", label: "Uploads" },
  { id: "chain", label: "On-chain" },
  { id: "nodes", label: "Nodes" },
  { id: "samples", label: "Samples" },
  { id: "events", label: "Smell events" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function Explorer() {
  const { stats, error, refresh } = useNetworkStats();
  const live = useLiveUploads();
  const { add, sealUpTo } = live;
  const [history, setHistory] = useState<NetworkHistory | null>(null);
  const [batches, setBatches] = useState<Batches | null>(null);
  const [tab, setTabState] = useState<Tab>("overview");
  const [chainKey, setChainKey] = useState(0);
  const now = useNow(1000);

  const loadBatches = useCallback(() => {
    void getJson<Batches>("/api/network/anchors?limit=10").then(setBatches).catch(() => undefined);
  }, []);
  useEffect(() => {
    const loadHistory = () => void getJson<NetworkHistory>("/api/network/history").then(setHistory).catch(() => undefined);
    const first = window.setTimeout(() => {
      loadHistory();
      loadBatches();
    }, 0);
    const timer = window.setInterval(loadHistory, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [loadBatches]);

  const { status } = useLiveStream({
    onUpload: (upload) => {
      add(upload);
      setBatches((current) => (current ? { ...current, pendingUploads: current.pendingUploads + 1 } : current));
      refresh();
    },
    onActivity: (activity) => {
      refresh();
      // "anchored … on Peaq" / dataset published: a commitment changed state.
      if (activity.kind === "anchor") {
        loadBatches();
        setChainKey((key) => key + 1);
      }
    },
    onAnchor: (anchor) => {
      sealUpTo(anchor);
      loadBatches();
      refresh();
    },
  });

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1) === "batches" ? "chain" : window.location.hash.slice(1);
      if (TABS.some((item) => item.id === id)) setTabState(id as Tab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const setTab = (id: Tab) => {
    setTabState(id);
    window.history.replaceState(null, "", id === "overview" ? window.location.pathname : `#${id}`);
  };

  return (
    <div className="explorer">
      <div className="ex-console">
        <Search />
        <LiveStrip status={status} uploads={live.uploads} batches={batches} now={now} />
      </div>
      {error && <p className="explorer-panel__error">{error} Retrying…</p>}

      <nav className="explorer-tabs" role="tablist" aria-label="Explorer sections">
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
            {item.label}
            {item.id === "nodes" && stats ? <span>{stats.nodes}</span> : null}
            {item.id === "chain" && batches ? <span>{batches.total}</span> : null}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <KpiTiles stats={stats} />
          <UnusualAir now={now} />
          {/* The map leads; the activity feed matches its height and scrolls. */}
          <div className="ex-hero">
            <section className="card ex-map">
              <div className="card-head">
                <h3 className="m-0">Live nodes worldwide</h3>
                <span className="text-sm text-muted">City-level locations, never exact</span>
              </div>
              <WorldMap nodes={stats?.nodeList ?? []} />
            </section>
            <ActivityFeed stats={stats} limit={40} className="ex-feed" />
          </div>
          <div className="ex-pair">
            <LatestUploads uploads={live.uploads} now={now} fresh={live.fresh} onAll={() => setTab("uploads")} />
            <LatestBatches batches={batches} now={now} onAll={() => setTab("chain")} />
          </div>
          <div className="ex-pair"><LiveCharts uploads={live.uploads} now={now} /></div>
          <HistoryCharts history={history} stats={stats} />
          <section className="card">
            <div className="card-head">
              <h3 className="m-0">Nodes</h3>
              <button type="button" className="text-link text-sm" onClick={() => setTab("nodes")}>All nodes →</button>
            </div>
            {stats && stats.nodeList.length === 0 ? (
              <div className="netdash__empty mt-4">
                <p>No nodes yet. Every number on this page is real and starts at zero.</p>
                <Link href="/app/add" className="button button--primary mt-4">Add your node →</Link>
              </div>
            ) : (
              stats && <NodesTable stats={stats} limit={8} />
            )}
          </section>
        </>
      )}

      {tab === "uploads" && (
        <section className="card">
          <div className="card-head">
            <h3 className="m-0">Latest uploads</h3>
            <span className="live-pill" data-state={status}><i />{status === "live" ? "Live" : "Reconnecting"}</span>
          </div>
          <UploadsTable uploads={live.uploads.slice(0, 10)} now={now} fresh={live.fresh} />
          {live.uploads.length > 0 && <Link href="/explorer/uploads" className="card-footer-link">View all uploads →</Link>}
        </section>
      )}

      {tab === "chain" && <OnChainTab batches={batches} now={now} reloadKey={chainKey} />}

      {tab === "nodes" && (
        <section className="card">
          <div className="card-head">
            <h3 className="m-0">Nodes</h3>
            <span className="text-sm text-muted">Each ESP32 is one node, owned by one wallet</span>
          </div>
          {stats ? <NodesTable stats={stats} controls /> : <p className="mt-3 text-sm text-muted">Loading…</p>}
        </section>
      )}

      {tab === "samples" && <SamplesTab now={now} names={new Map((stats?.nodeList ?? []).map((node) => [node.id, { name: node.name, avatar: node.avatar, verified: node.verified }]))} />}
      {tab === "events" && <EventsTab now={now} />}
    </div>
  );
}

export { UploadsTable };
