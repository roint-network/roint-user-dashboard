"use client";

import Link from "@/app/i18n/Link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Profile, ProfileNode } from "@/app/api/wallets/[address]/profile/route";
import { BarChart, HBarList } from "@/app/components/BarChart";
import { ago, flag, short } from "@/app/components/explorer/Explorer";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { NodeIdentityEditor } from "@/app/components/node/NodeIdentityEditor";
import { formatReward } from "@/app/lib/rewards";
import { useLiveStream, useNow } from "@/app/lib/use-live";
import { absoluteUrl } from "@/app/lib/hosts";

const RELOAD_THROTTLE_MS = 5_000;
const FALLBACK_REFRESH_MS = 30_000;

/** Loads a profile, and reloads it (throttled) whenever one of its nodes uploads or has activity. */
export function useProfile(address: string) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const last = useRef(0);
  const pending = useRef<number | null>(null);

  const load = useCallback(async () => {
    last.current = Date.now();
    try {
      const response = await fetch(`/api/wallets/${address}/profile`, { cache: "no-store" });
      const data = (await response.json()) as Profile | { error: string };
      if (!response.ok || "error" in data) throw new Error("error" in data ? data.error : "Unavailable");
      setProfile(data);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Profile unavailable.");
    }
  }, [address]);

  const refresh = useCallback(() => {
    if (pending.current !== null) return;
    pending.current = window.setTimeout(() => {
      pending.current = null;
      void load();
    }, Math.max(0, last.current + RELOAD_THROTTLE_MS - Date.now()));
  }, [load]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), FALLBACK_REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      if (pending.current !== null) window.clearTimeout(pending.current);
    };
  }, [load]);

  const ids = useMemo(() => new Set(profile?.nodes.map((node) => node.id) ?? []), [profile]);
  const { status } = useLiveStream({
    onUpload: (upload) => ids.has(upload.nodeId) && refresh(),
    onActivity: (activity) => activity.nodeId !== null && ids.has(activity.nodeId) && refresh(),
  });
  return { profile, error, status };
}

/** Deterministic avatar from the address: a mirrored 5×5 pattern on a two-hue gradient. */
export function Identicon({ address, size = 72 }: { address: string; size?: number }) {
  const hex = address.toLowerCase().replace(/^0x/, "").padEnd(40, "0");
  const byte = (index: number) => parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  const hueA = Math.round((byte(0) / 255) * 360);
  const hueB = (hueA + 60 + Math.round((byte(1) / 255) * 120)) % 360;
  const cells: [number, number][] = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      if (byte(2 + row * 3 + col) % 2 === 0) {
        cells.push([col, row]);
        if (col < 2) cells.push([4 - col, row]);
      }
    }
  }
  const id = `id-${hex.slice(0, 8)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 70 70" className="identicon" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${hueA} 75% 55%)`} />
          <stop offset="1" stopColor={`hsl(${hueB} 70% 50%)`} />
        </linearGradient>
      </defs>
      <rect width="70" height="70" rx="18" fill={`url(#${id})`} />
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={10 + x * 10} y={10 + y * 10} width="10" height="10" fill="rgb(255 255 255 / .82)" />
      ))}
    </svg>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="button button--secondary button--small"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="spark spark--empty" aria-hidden="true" />;
  const min = Math.min(...values);
  const max = Math.max(min + 1, ...values);
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 100},${27 - ((value - min) / (max - min)) * 24}`).join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}

export function percent(value: number) {
  return value > 0 && value < 0.01 ? "<1%" : `${Math.round(value * 100)}%`;
}

export type Step = { tone: "do" | "warn" | "ok"; title: string; detail: string; href?: string; cta?: string };

/** What the owner should do next, most important first. */
export function nextSteps(profile: Profile, now: number): Step[] {
  const steps: Step[] = [];
  if (profile.banned) steps.push({ tone: "warn", title: "This wallet can't earn rewards", detail: "The network operators restricted this wallet. Contact the maintainers on GitHub if you think this is a mistake." });
  for (const offer of profile.incoming ?? []) {
    steps.push({ tone: "do", title: `You've been offered “${offer.name}”`, detail: `From ${offer.from.slice(0, 6)}…${offer.from.slice(-4)}. Accept to make it yours; new rewards then come to this wallet.`, href: `/app/transfer/${offer.nodeId}`, cta: "Review" });
  }
  if (profile.nodes.length === 0) {
    steps.push({ tone: "do", title: "Join your first node", detail: "An ESP32 and an MQ-135 or MQ-3. The browser flashes it and puts it on the map in about 15 minutes.", href: "/app/add", cta: "Start joining" });
    return steps;
  }
  if (!profile.rules.rewardsEnabled) steps.push({ tone: "warn", title: "Rewards are paused network-wide", detail: "Uploads are still recorded. Rewards resume when operators turn them back on." });
  // Offline nodes are one step, not one per node: the fix is the same for all of them.
  const offline = profile.nodes.filter((node) => !node.online && node.status !== "suspended");
  const neverSeen = offline.filter((node) => !node.lastSeenAt);
  const dropped = offline.filter((node) => node.lastSeenAt);
  if (dropped.length === 1) {
    const node = dropped[0]!;
    steps.push({ tone: "warn", title: `“${node.name}” is offline`, detail: `No upload for ${ago(node.lastSeenAt!, now)}. Check its power, then its Wi-Fi.`, href: "/app/add#manage", cta: "Fix Wi-Fi" });
  } else if (dropped.length > 1) {
    const names = dropped.slice(0, 2).map((node) => node.name).join(", ");
    steps.push({ tone: "warn", title: `${dropped.length} nodes are offline`, detail: `${names}${dropped.length > 2 ? ` and ${dropped.length - 2} more` : ""}. Check power first, then Wi-Fi.`, href: "/app/nodes", cta: "See nodes" });
  }
  if (neverSeen.length > 0) {
    steps.push({ tone: "warn", title: neverSeen.length === 1 ? `“${neverSeen[0]!.name}” hasn't uploaded yet` : `${neverSeen.length} nodes haven't uploaded yet`, detail: "Finish Go live so the node gets your Wi-Fi details.", href: "/app/add", cta: "Finish setup" });
  }
  for (const node of profile.nodes) {
    const name = `“${node.name}”`;
    if (node.status === "suspended") steps.push({ tone: "warn", title: `${name} is suspended`, detail: "Its uploads are recorded but don't earn rewards.", href: `/nodes/${node.id}`, cta: "Open node" });
    if (node.restarts24h >= 5) {
      steps.push({
        tone: "warn",
        title: `${name} restarted ${node.restarts24h} times today`,
        detail: node.lastResetReason === "brownout"
          ? "Brownouts: give the sensor heater its own 5 V supply and use a 1 A charger."
          : "Each restart means another warm-up. Check power, then update the firmware.",
        href: `/nodes/${node.id}`,
        cta: "See diagnosis",
      });
    }
    if (node.firmwareOutdated) steps.push({ tone: "do", title: `Update ${name}'s firmware`, detail: `It runs ${node.firmware}; uploads earn from ${profile.rules.minFirmware}. The node ID stays the same.`, href: "/app/add", cta: "Update over USB" });
    if (node.online && node.earnedToday >= profile.rules.dailyCapPerNode) steps.push({ tone: "ok", title: `${name} hit today's cap`, detail: `${formatReward(profile.rules.dailyCapPerNode)} tROINT, the daily maximum. Its data still counts.` });
  }
  if (profile.ai.toLabel.length > 0) {
    const first = profile.ai.toLabel[0]!;
    steps.push({ tone: "do", title: `Name ${profile.ai.toLabel.length === 5 ? "5+" : profile.ai.toLabel.length} smell event${profile.ai.toLabel.length === 1 ? "" : "s"}`, detail: "Say what it was (cooking, smoke, perfume…). Each name trains the open model.", href: `/nodes/${first.nodeId}`, cta: "Name them" });
  }
  const uncalibrated = profile.nodes.find((node) => node.purpose !== "environment" && (!node.calibrated.blank || !node.calibrated.reference));
  if (uncalibrated) {
    steps.push({ tone: "do", title: `Calibrate “${uncalibrated.name}” for samples`, detail: "Record a blank and an ethanol reference once, so its samples compare with other nodes.", href: "/app/samples", cta: "Calibrate" });
  }
  const unverified = profile.nodes.find((node) => !node.verified && node.verification === "none");
  if (unverified && steps.length === 0) {
    steps.push({ tone: "ok", title: `Get the blue tick for “${unverified.name}” (optional)`, detail: "Scan its QR sticker and take two photos. Verified nodes stand out on the explorer.", href: `/app/verify/${unverified.id}`, cta: "Verify" });
  }
  if (steps.length === 0) {
    steps.push({ tone: "ok", title: "Everything is healthy", detail: "All your nodes are online and earning.", href: "/app/add", cta: "Add a node" });
  }
  return steps;
}

export function StepsCard({ steps }: { steps: Step[] }) {
  return (
    <section className="card">
      <h3 className="m-0">Next steps</h3>
      <ul className="todo">
        {steps.slice(0, 6).map((step, index) => (
          <li key={index} data-tone={step.tone}>
            <i aria-hidden="true">{step.tone === "warn" ? "!" : step.tone === "ok" ? "✓" : "→"}</i>
            <div>
              <b>{step.title}</b>
              <p>{step.detail}</p>
            </div>
            {step.href && step.cta && <Link href={step.href} className="button button--secondary button--small">{step.cta}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One node's health and earnings. `editable` lets its owner rename it and pick an avatar. */
export function NodeCard({ node: initial, cap, editable = false }: { node: ProfileNode; cap: number; editable?: boolean }) {
  const now = useNow(5000);
  const [identity, setIdentity] = useState<{ name: string; custom: boolean; avatar: string } | null>(null);
  const [editing, setEditing] = useState(false);
  // A saved edit shows immediately; the next profile refresh carries the same values.
  const node = identity ? { ...initial, ...identity } : initial;
  const validShare = node.uploads24h ? node.valid24h / node.uploads24h : 0;
  return (
    <article className="node-card2">
      <div className="node-card2__head">
        <NodeBadge id={node.id} name={node.name} avatar={node.avatar} verified={node.verified} online={node.online} size={36} />
        {node.status === "suspended" ? <span className="badge badge--suspended">Suspended</span> : <span className={node.online ? "badge badge--live" : "badge badge--planned"}>{node.online ? "Online" : "Offline"}</span>}
      </div>
      <p className="node-card2__meta">
        {flag(node.countryCode)} {[node.city, node.country].filter(Boolean).join(", ") || "Unknown location"} · {node.board.toUpperCase()} · fw {node.firmware}
        {node.firmwareOutdated && <span className="qbadge ml-2">Update</span>}
        <span className="purpose-chip" data-purpose={node.purpose}>{node.purpose === "environment" ? "Environment" : node.purpose === "samples" ? "Samples" : "Environment + samples"}</span>
      </p>
      <div className="node-card2__sensors">
        {node.sensors.map((item) => {
          const air = node.air[item.sensor];
          return (
            <span key={item.pin} className="air-chip" data-level={!air ? "ok" : air.score >= 90 ? "ok" : air.score >= 70 ? "mid" : "high"}>
              {item.sensor} {air ? air.score : "…"}
            </span>
          );
        })}
        <span className="text-xs text-muted">air signal / 100</span>
      </div>
      <Sparkline values={node.spark} />
      <dl className="node-card2__stats">
        <div><dt>Uptime 24 h</dt><dd>{percent(node.uptime24h)}</dd></div>
        <div><dt>Valid 24 h</dt><dd>{node.uploads24h ? percent(validShare) : "—"}</dd></div>
        <div><dt>Restarts 24 h</dt><dd className={node.restarts24h >= 5 ? "text-warn" : undefined}>{node.restarts24h}</dd></div>
        <div><dt>Wi-Fi</dt><dd>{node.rssi !== null ? `${node.rssi} dBm` : "—"}</dd></div>
      </dl>
      <div>
        <div className="node-card2__earn"><span>Today {formatReward(node.earnedToday)} / {formatReward(cap)} tROINT</span><span>Total {formatReward(node.rewardUnits)}</span></div>
        <div className="progress mt-1"><i style={{ width: `${Math.min(100, (node.earnedToday / Math.max(1, cap)) * 100)}%` }} /></div>
      </div>
      <div className="node-card2__foot">
        <span>Last upload {node.lastSeenAt ? `${ago(node.lastSeenAt, now)} ago` : "never"} · joined {new Date(node.createdAt).toLocaleDateString()}</span>
        <span className="node-card2__actions">
          {editable && !node.verified && node.verification !== "pending" && <Link href={`/app/verify/${node.id}`} className="button button--secondary button--small" title="Get the blue tick">Verify</Link>}
          {editable && node.verification === "pending" && <span className="verified-chip verified-chip--pending">In review</span>}
          {editable && <button type="button" className="button button--secondary button--small" onClick={() => setEditing(true)}>{node.custom ? "Edit" : "Name it"}</button>}
          {editable && <Link href="/app/add#manage" className="button button--secondary button--small" title="Change Wi-Fi, update firmware, or update location">Manage</Link>}
          <Link href={`/nodes/${node.id}`} className="button button--secondary button--small">Open</Link>
        </span>
      </div>
      {editing && (
        <NodeIdentityEditor
          node={{ id: node.id, name: node.name, custom: node.custom, avatar: node.avatar, city: node.city }}
          onClose={() => setEditing(false)}
          onSaved={setIdentity}
        />
      )}
    </article>
  );
}

export function Achievements({ profile, compact }: { profile: Profile; compact?: boolean }) {
  const earned = profile.achievements.filter((item) => item.earned);
  const next = profile.achievements.filter((item) => !item.earned).sort((a, b) => b.progress / b.goal - a.progress / a.goal);
  const list = compact ? [...earned.slice(-3), ...next.slice(0, 3)] : [...earned, ...next];
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Achievements</h3>
        <span className="text-sm text-muted">{earned.length} of {profile.achievements.length} earned</span>
      </div>
      <ul className="badges">
        {list.map((item) => (
          <li key={item.id} data-earned={item.earned}>
            <span className="badges__icon" aria-hidden="true">{item.earned ? "★" : "☆"}</span>
            <div>
              <b>{item.name}</b>
              <p>{item.description}</p>
              {!item.earned && (
                <>
                  <div className="progress mt-1"><i style={{ width: `${(item.progress / item.goal) * 100}%` }} /></div>
                  <small>{item.progress.toLocaleString()} / {item.goal.toLocaleString()}</small>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AiCard({ profile, isOwner }: { profile: Profile; isOwner: boolean }) {
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">AI contribution</h3>
        <Link href="/intelligence" className="text-sm text-link">The open model →</Link>
      </div>
      <dl className="mini-stats">
        <div><dt>Smell events detected</dt><dd>{profile.ai.events.toLocaleString()}</dd></div>
        <div><dt>Named by you</dt><dd>{profile.ai.labelled.toLocaleString()}</dd></div>
      </dl>
      {profile.ai.toLabel.length > 0 ? (
        <ul className="feed">
          {profile.ai.toLabel.map((event) => (
            <li key={event.id}>
              <span className="feed__kind feed__kind--event">smell</span>
              <span className="feed__text">
                <Link href={`/nodes/${event.nodeId}`} className="feed__node">{profile.nodes.find((node) => node.id === event.nodeId)?.name ?? event.nodeId.slice(0, 8)}</Link> {event.sensor}
                {event.guess ? `, AI guesses ${event.guess}` : ", unnamed"}
              </span>
              {isOwner ? <Link href={`/nodes/${event.nodeId}`} className="text-link text-xs">Name it</Link> : <time className="text-muted">{ago(event.endedAt)}</time>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">{profile.ai.events === 0 ? "No smell events yet. They're detected when the air changes sharply against a node's own baseline." : "All detected events are named. Thank you!"}</p>
      )}
    </section>
  );
}

const KIND_LABEL: Record<string, string> = { joined: "join", upload: "data", event: "smell", label: "label", anchor: "chain" };

const FILTERS = [
  { id: "all", label: "All" },
  { id: "upload", label: "Uploads" },
  { id: "event", label: "Smell events" },
  { id: "label", label: "Names" },
  { id: "other", label: "Joins and chain" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];
type ActivityRow = { item: Profile["activity"][number]; count: number; reward: number; first: string };

/** Runs of uploads from one node become one row, so the feed reads as events, not a log. */
function groupActivity(items: Profile["activity"]): ActivityRow[] {
  const rows: ActivityRow[] = [];
  for (const item of items) {
    const reward = Number(/\(\+([\d.]+) tROINT\)/.exec(item.text)?.[1] ?? 0);
    const last = rows.at(-1);
    if (item.kind === "upload" && last?.item.kind === "upload" && last.item.nodeId === item.nodeId && new Date(last.item.ts).toDateString() === new Date(item.ts).toDateString()) {
      last.count += 1;
      last.reward += reward;
      last.first = item.ts;
    } else {
      rows.push({ item, count: 1, reward, first: item.ts });
    }
  }
  return rows;
}

function timeRange(from: string, to: string) {
  const format = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return format(from) === format(to) ? format(to) : `${format(from)}–${format(to)}`;
}

export function ActivityList({ profile }: { profile: Profile }) {
  const now = useNow(5000);
  const [filter, setFilter] = useState<Filter>("all");
  const groups = useMemo(() => {
    const items = profile.activity.filter((item) => filter === "all" || (filter === "other" ? item.kind === "joined" || item.kind === "anchor" : item.kind === filter));
    const map = new Map<string, Profile["activity"]>();
    for (const item of items) {
      const day = new Date(item.ts).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
      map.set(day, [...(map.get(day) ?? []), item]);
    }
    return [...map].map(([day, list]) => [day, groupActivity(list)] as const);
  }, [profile.activity, filter]);
  const name = (id: string) => profile.nodes.find((node) => node.id === id)?.name ?? id.slice(0, 8);
  return (
    <section className="card">
      <div className="card-head"><h3 className="m-0">Activity</h3><span className="text-sm text-muted">live</span></div>
      <div className="chip-row" role="group" aria-label="Filter activity">
        {FILTERS.map((item) => (
          <button key={item.id} type="button" className="chip" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>
        ))}
      </div>
      {groups.length === 0 && <p className="mt-4 text-sm text-muted">{filter === "all" ? "No activity yet." : "Nothing of this kind yet."}</p>}
      {groups.map(([day, rows]) => (
        <div key={day} className="mt-4">
          <p className="feed__day">{day}</p>
          <ul className="feed">
            {rows.map(({ item, count, reward, first }, index) => (
              <li key={`${item.ts}-${index}`}>
                <span className={`feed__kind feed__kind--${item.kind}`}>{KIND_LABEL[item.kind]}</span>
                <span className="feed__text">
                  {item.nodeId ? <Link href={`/nodes/${item.nodeId}`} className="feed__node">{name(item.nodeId)}</Link> : "Network"}{" "}
                  {count > 1
                    ? <>sent {count} uploads{reward > 0 ? <>, <b className="feed__reward">+{Number(reward.toFixed(4))} tROINT</b></> : null}<span className="text-muted"> · {timeRange(first, item.ts)}</span></>
                    : item.text}
                </span>
                <time className="text-muted">{ago(item.ts, now)}</time>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function EarningsChart({ profile, days }: { profile: Profile; days: number }) {
  return (
    <BarChart
      ariaLabel={`tROINT earned per day, last ${days} days`}
      xFormat="date"
      format={formatReward}
      series={[{ name: "tROINT", color: "var(--chart-1)" }]}
      data={profile.earnings.days.slice(-days).map((row) => ({ t: `${row.day}T00:00:00Z`, values: [row.units] }))}
    />
  );
}

/** `inApp`: the owner's Rewards page already has the claim card, so the rules shrink to one line. */
export function RewardsTab({ profile, inApp = false }: { profile: Profile; inApp?: boolean }) {
  const valid24 = profile.nodes.reduce((sum, node) => sum + node.valid24h, 0);
  const projected = Math.min(valid24 * profile.rules.rewardPerUpload, profile.rules.dailyCapPerNode * Math.max(1, profile.nodes.length));
  return (
    <div className="grid gap-4">
      <dl className="metrics metrics--5">
        <div><dt>Today</dt><dd>{formatReward(profile.earnings.today)}</dd><small>tROINT since 00:00 UTC</small></div>
        <div><dt>Last 7 days</dt><dd>{formatReward(profile.earnings.last7)}</dd></div>
        <div><dt>Last 30 days</dt><dd>{formatReward(profile.earnings.last30)}</dd></div>
        <div><dt>All time</dt><dd>{formatReward(profile.rewardUnits)}</dd></div>
        <div><dt>At today&apos;s pace</dt><dd>{formatReward(projected)}</dd><small>per day, from the last 24 h</small></div>
      </dl>
      <div className="explorer__grid">
        <section className="card">
          <div className="card-head"><h3 className="m-0">Earned per day</h3><span className="text-sm text-muted">30 days, UTC</span></div>
          <EarningsChart profile={profile} days={30} />
        </section>
        <section className="card">
          <h3 className="m-0">By node</h3>
          <HBarList empty="No nodes yet." format={formatReward} rows={profile.nodes.map((node) => ({ label: node.name, value: node.rewardUnits }))} />
        </section>
      </div>
      {inApp ? (
        <p className="app-rules">
          <span><b>{formatReward(profile.rules.rewardPerUpload)} tROINT</b> per valid upload</span>
          <span><b>{formatReward(profile.rules.dailyCapPerNode)} tROINT</b> max per node per UTC day</span>
          <span>Flagged uploads earn nothing</span>
          <Link href="/docs/rewards" className="text-link">The full math →</Link>
        </p>
      ) : (
      <div className="explorer__grid">
        <section className="card">
          <h3 className="m-0">How rewards work</h3>
          <ul className="rules">
            <li><b>{formatReward(profile.rules.rewardPerUpload)} tROINT</b> for each upload that passes every check: valid signature, warmed-up sensor, not stuck or saturated, current firmware.</li>
            <li><b>{formatReward(profile.rules.dailyCapPerNode)} tROINT</b> maximum per node per UTC day, so faster uploads don&apos;t earn more.</li>
            <li>Rewards go to the wallet that owns the node. One ESP32 is one node.</li>
            <li>Suspended nodes and restricted wallets don&apos;t earn. Every upload is still public on the <Link href="/explorer#uploads" className="text-link">explorer</Link>.</li>
          </ul>
        </section>
        <section className="card">
          <h3 className="m-0">Claim</h3>
          <p className="mt-2 text-sm">tROINT are test rewards. Earnings are published on Peaq once a day and can then be claimed to this wallet on-chain.</p>
          <p className="mono mt-3 text-2xl text-ink">{formatReward(profile.rewardUnits)} <span className="text-base text-muted">tROINT earned</span></p>
          <Link href="/app/rewards" className="button button--secondary mt-4">Claim on-chain →</Link>
        </section>
      </div>
      )}
    </div>
  );
}

/** Headline numbers for a contributor. */
export function ProfileKpis({ profile }: { profile: Profile }) {
  const online = profile.nodes.filter((node) => node.online).length;
  const valid24 = profile.nodes.reduce((sum, node) => sum + node.valid24h, 0);
  const uploads24 = profile.nodes.reduce((sum, node) => sum + node.uploads24h, 0);
  return (
    <dl className="metrics metrics--5">
      <div>
        <dt>tROINT earned</dt>
        <dd key={profile.rewardUnits} className="tick">{formatReward(profile.rewardUnits)}</dd>
        <small>{profile.earnings.today > 0 ? `+${formatReward(profile.earnings.today)} today` : "nothing yet today"}</small>
      </div>
      <div>
        <dt>Rank</dt>
        <dd>{profile.rank ? `#${profile.rank}` : "—"}</dd>
        <small>{profile.rank === 1 ? "Top of the network" : profile.gapToNext !== null ? `${formatReward(profile.gapToNext)} tROINT to #${profile.rank! - 1}` : <Link href="/leaderboard" className="text-link">Leaderboard →</Link>}</small>
      </div>
      <div><dt>Streak</dt><dd>{profile.streak} <span className="text-base text-muted">day{profile.streak === 1 ? "" : "s"}</span></dd><small>days in a row with valid data</small></div>
      <div><dt>Nodes online</dt><dd>{online}<span className="text-base text-muted"> / {profile.nodes.length}</span></dd><small>{uploads24 ? `${percent(valid24 / uploads24)} of 24 h uploads valid` : "no uploads in 24 h"}</small></div>
      <div><dt>Valid uploads</dt><dd>{profile.validUploads.toLocaleString()}</dd><small>{valid24.toLocaleString()} in the last 24 h</small></div>
    </dl>
  );
}

/** One row per node: status, uptime, valid share, today's earnings. */
export function NodeHealth({ profile, onAll }: { profile: Profile; onAll?: () => void }) {
  const now = useNow(5000);
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Node health</h3>
        {onAll ? <button type="button" className="text-link text-sm" onClick={onAll}>All nodes →</button> : <Link href="/app/nodes" className="text-link text-sm">All nodes →</Link>}
      </div>
      <div className="table-wrap">
        <table className="data-table data-table--compact data-table--stack">
          <thead><tr><th>Node</th><th>Status</th><th>Uptime 24 h</th><th>Valid 24 h</th><th>Today</th><th>Last upload</th></tr></thead>
          <tbody>
            {profile.nodes.map((node) => (
              <tr key={node.id}>
                <td><span className="inline-flex items-center gap-2"><i className={node.online ? "dot dot--on" : "dot"} /><NodeBadge id={node.id} name={node.name} avatar={node.avatar} verified={node.verified} size={24} /></span></td>
                {/* data-label: on a phone each row stacks, and the labels replace the header. */}
                <td data-label="Status">{node.status === "suspended" ? "Suspended" : node.online ? "Online" : "Offline"}</td>
                <td data-label="Uptime 24 h">{percent(node.uptime24h)}</td>
                <td data-label="Valid 24 h">{node.uploads24h ? percent(node.valid24h / node.uploads24h) : "—"}</td>
                <td data-label="Today">{formatReward(node.earnedToday)}</td>
                <td data-label="Last upload">{node.lastSeenAt ? `${ago(node.lastSeenAt, now)} ago` : "never"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const TABS = ["overview", "nodes", "rewards", "activity"] as const;
type Tab = (typeof TABS)[number];

/** A contributor's profile. `isOwner` adds next steps and owner actions; everything else is public. */
export function ProfileView({ address, isOwner, ownerPanel }: { address: string; isOwner: boolean; ownerPanel?: React.ReactNode }) {
  const { profile, error, status } = useProfile(address);
  const [tab, setTab] = useState<Tab>("overview");
  const now = useNow(5000);

  if (error && !profile) return <div className="profile"><div className="card"><p className="explorer-panel__error">{error}</p></div></div>;
  if (!profile) return <div className="profile"><div className="card"><p className="text-muted">Loading profile…</p></div></div>;

  const countries = [...new Map(profile.nodes.filter((node) => node.countryCode).map((node) => [node.countryCode, node.country])).entries()];
  const steps = nextSteps(profile, now);
  const share = typeof window === "undefined" ? `/profile/${profile.address}` : absoluteUrl(`/profile/${profile.address}`, window.location.origin);

  return (
    <div className="profile">
      <section className="profile-hero">
        <Identicon address={profile.address} />
        <div className="profile-hero__main">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="profile-hero__name mono" title={profile.address}>{short(profile.address)}</h1>
            {isOwner && <span className="badge badge--live">You</span>}
            <span className="tier">{profile.tier.name}</span>
            {profile.banned && <span className="badge badge--suspended">Restricted</span>}
          </div>
          <p className="profile-hero__meta">
            {profile.rank ? <>Rank <b>#{profile.rank}</b> of {profile.rankedWallets}</> : "Not ranked yet"}
            {" · "}
            {profile.memberSince ? <>Contributor since <b>{new Date(profile.memberSince).toLocaleDateString([], { month: "short", year: "numeric", day: "numeric" })}</b></> : "No contributions yet"}
            {countries.length > 0 && <> · {countries.map(([code, name]) => <span key={code} title={name ?? ""}>{flag(code)}</span>)}</>}
          </p>
          <div className="profile-hero__tier">
            <div className="progress"><i style={{ width: `${Math.round(profile.tier.progress * 100)}%` }} /></div>
            <small>{profile.tier.next ? `${percent(profile.tier.progress)} of the way to ${profile.tier.next}` : "Top tier reached"}</small>
          </div>
        </div>
        <div className="profile-hero__actions">
          <CopyButton text={profile.address} label="Copy address" />
          <CopyButton text={share} label="Share profile" />
          <a href={`/api/wallets/${profile.address}/export?days=7`} className="button button--secondary button--small">Export data (CSV)</a>
          <span className="live-pill" data-state={status}><i />{status === "live" ? "Live" : "Reconnecting"}</span>
        </div>
      </section>

      <ProfileKpis profile={profile} />

      <nav className="explorer-tabs" role="tablist" aria-label="Profile sections">
        {TABS.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {id[0]!.toUpperCase() + id.slice(1)}
            {id === "nodes" && <span>{profile.nodes.length}</span>}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className="explorer__grid">
            <div className="grid min-w-0 gap-4">
              <section className="card">
                <div className="card-head">
                  <h3 className="m-0">Earnings · 14 days</h3>
                  <button type="button" className="text-link text-sm" onClick={() => setTab("rewards")}>Rewards →</button>
                </div>
                <EarningsChart profile={profile} days={14} />
              </section>
              {profile.nodes.length > 0 && <NodeHealth profile={profile} onAll={() => setTab("nodes")} />}
              <Achievements profile={profile} compact />
            </div>
            <div className="profile-side grid min-w-0 gap-4">
              {isOwner && <StepsCard steps={steps} />}
              <AiCard profile={profile} isOwner={isOwner} />
              {ownerPanel}
            </div>
          </div>
        </>
      )}

      {tab === "nodes" && (
        profile.nodes.length === 0 ? (
          <section className="card netdash__empty">
            <p>No nodes yet.{isOwner ? " Join with an ESP32 and a gas sensor; it takes about 10 minutes." : ""}</p>
            {isOwner && <Link href="/app/add" className="button button--primary mt-4">Add your node →</Link>}
          </section>
        ) : (
          <div className="node-grid">
            {profile.nodes.map((node) => <NodeCard key={node.id} node={node} cap={profile.rules.dailyCapPerNode} editable={isOwner} />)}
            {isOwner && (
              <Link href="/app/add" className="node-card2 node-card2--add">
                <span aria-hidden="true">+</span>
                <b>Add a node</b>
                <small>One ESP32 = one node, owned by this wallet</small>
              </Link>
            )}
          </div>
        )
      )}

      {tab === "rewards" && <RewardsTab profile={profile} />}

      {tab === "activity" && (
        <div className="explorer__grid">
          <ActivityList profile={profile} />
          <Achievements profile={profile} />
        </div>
      )}
    </div>
  );
}
