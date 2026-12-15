"use client";

import Image from "next/image";
import Link from "@/app/i18n/Link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { LiveCharts, short, UploadsTable, useLiveUploads } from "@/app/components/explorer/Explorer";
import { LineChart, SENSOR_COLORS } from "@/app/components/LineChart";
import { airLabel } from "@/app/lib/air";
import { formatReward } from "@/app/lib/rewards";
import { useLiveStream, useNow } from "@/app/lib/use-live";
import { NodeAvatar, SimulatedChip, VerifiedTick } from "@/app/components/node/NodeAvatar";
import { NodeEvents } from "@/app/components/node/NodeEvents";
import { NodeIdentityEditor } from "@/app/components/node/NodeIdentityEditor";
import { NodeOwnership, type OnChainIdentity } from "@/app/components/node/NodeOwnership";
import { NodeUptime } from "@/app/components/node/NodeUptime";
import { PurposeEditor } from "@/app/components/samples/SamplesPage";
import { NODE_PURPOSES } from "@/app/lib/sessions";
import { useWallet } from "@/app/providers/Web3Providers";

type NodeData = {
  simulated: boolean;
  id: string;
  name: string;
  custom: boolean;
  avatar: string;
  verified: boolean;
  verification: "none" | "pending" | "approved" | "rejected";
  verifiedAt: string | null;
  onChain: OnChainIdentity;
  purpose: "environment" | "samples" | "both";
  owner: string;
  board: string;
  chip: string;
  firmware: string;
  sensors: { sensor: string; pin: number }[];
  country: string | null;
  city: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  online: boolean;
  rssi: number | null;
  air: Record<string, { score: number; ratio: number }>;
  rewardUnits: number;
  validUploads: number;
  totalUploads: number;
  restarts15m: number;
  status: "active" | "suspended";
  lastResetReason: string | null;
  readings: { ts: string; sensor: string; gpio: number; adcRaw: number; adcPinMv: number }[];
};

export function NodeView({ id }: { id: string }) {
  const [node, setNode] = useState<NodeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const wallet = useWallet();
  const reloadTimer = useRef<number | null>(null);
  const live = useLiveUploads(id);
  const { add, sealUpTo } = live;
  const now = useNow(1000);
  const { status } = useLiveStream(
    {
      onUpload: (upload) => {
        add(upload);
        // Coalesce bursts into one refresh of the node summary.
        if (reloadTimer.current === null) {
          reloadTimer.current = window.setTimeout(() => {
            reloadTimer.current = null;
            setReloadKey((key) => key + 1);
          }, 1000);
        }
      },
      onAnchor: sealUpTo,
    },
    id,
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`/api/nodes/${id}`, { cache: "no-store" });
        const data = (await response.json()) as NodeData | { error: string };
        if (!response.ok || "error" in data) throw new Error("error" in data ? data.error : "Unavailable");
        if (active) {
          setNode(data);
          setError(null);
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Node unavailable.");
      }
    };
    void load();
    // Fallback in case the live stream is unavailable.
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [id, reloadKey]);

  useEffect(() => {
    void QRCode.toDataURL(window.location.href, { margin: 1, width: 180, color: { dark: "#07090D", light: "#FFFFFF" } }).then(setQr);
  }, [id]);

  if (error && !node) {
    return (
      <div className="card">
        <p className="explorer-panel__error">{error}</p>
        <Link href="/explorer" className="text-link mt-3 inline-block">Back to the network →</Link>
      </div>
    );
  }
  if (!node) return <p className="text-muted">Loading node…</p>;

  const series = node.sensors.map((item) => ({
    name: item.sensor,
    color: SENSOR_COLORS[item.sensor] ?? "var(--muted)",
    points: node.readings.filter((reading) => reading.gpio === item.pin).map((reading) => ({ t: reading.ts, v: reading.adcRaw })),
  }));
  const latest = node.sensors.map((item) => ({
    ...item,
    value: node.readings.filter((reading) => reading.gpio === item.pin).at(-1),
  }));

  const isOwner = wallet.address?.toLowerCase() === node.owner.toLowerCase();
  return (
    <div className="grid grid-cols-1 gap-4">
      <header className="node-hero">
        <NodeAvatar avatar={node.avatar} nodeId={node.id} size={64} online={node.online} />
        <div className="min-w-0">
          <p className="eyebrow m-0" title="A sensor device with its own chip key. It provides data; it does not run or validate the blockchain.">ROInt Node{node.custom ? "" : " · automatic name"}</p>
          <h1>{node.name}{node.verified && <VerifiedTick size={28} />}{node.simulated && <SimulatedChip />}</h1>
          <p className="node-hero__meta">
            <code>{node.id}</code> · {node.sensors.map((item) => item.sensor).join(" + ")} · {NODE_PURPOSES.find((item) => item.id === node.purpose)?.title} · owned by{" "}
            <Link href={`/profile/${node.owner}`} className="text-link mono">{short(node.owner)}</Link>
            {isOwner && <span className="badge badge--live ml-2">You</span>}
          </p>
        </div>
        <div className="node-hero__actions">
          {node.verified ? (
            <span className="verified-chip"><VerifiedTick size={16} /> Verified{node.verifiedAt ? ` · ${new Date(node.verifiedAt).toLocaleDateString()}` : ""}</span>
          ) : isOwner && node.verification === "pending" ? (
            <span className="verified-chip verified-chip--pending">Verification in review</span>
          ) : isOwner ? (
            <Link href={`/app/verify/${node.id}`} className="button button--secondary">{node.verification === "rejected" ? "Retry verification" : "Get verified"}</Link>
          ) : null}
          {isOwner && <button type="button" className="button button--secondary" onClick={() => setEditing(true)}>Edit name &amp; avatar</button>}
        </div>
      </header>
      {editing && (
        <NodeIdentityEditor
          node={{ id: node.id, name: node.name, custom: node.custom, avatar: node.avatar, city: node.city }}
          onClose={() => setEditing(false)}
          onSaved={(identity) => setNode((current) => (current ? { ...current, ...identity } : current))}
        />
      )}
      {node.status === "suspended" && (
        <p className="notice notice--warn" role="status">
          <strong>This node is suspended by the network operators.</strong> Its uploads are still recorded but don&apos;t earn rewards.
        </p>
      )}
      {node.restarts15m >= 3 && <RestartWarning count={node.restarts15m} reason={node.lastResetReason} />}
      <dl className="metrics">
        <div>
          <dt><span className={node.online ? "badge badge--live" : "badge badge--planned"}>{node.online ? "Online" : "Offline"}</span>Status</dt>
          <dd>{node.lastSeenAt ? new Date(node.lastSeenAt).toLocaleTimeString() : "—"}</dd>
          <small>last upload</small>
        </div>
        {latest.map((item) => {
          const air = node.air[item.sensor];
          return (
            <div key={item.pin}>
              <dt>{item.sensor} · air signal</dt>
              <dd>{air ? air.score : "—"}<small className="text-base text-muted"> / 100</small></dd>
              <small>{air ? `${airLabel(air.score)} · raw ${item.value?.adcRaw ?? "—"} (×${air.ratio.toFixed(2)} baseline)` : `raw ${item.value?.adcRaw ?? "—"} · baseline forming`}</small>
            </div>
          );
        })}
        <div>
          <dt>Rewards</dt>
          <dd>{formatReward(node.rewardUnits)}</dd>
          <small>tROINT · {node.totalUploads ? Math.round((node.validUploads / node.totalUploads) * 100) : 0}% of uploads valid</small>
        </div>
        <div>
          <dt>Location</dt>
          <dd className="text-xl">{[node.city, node.country].filter(Boolean).join(", ") || "Unknown"}</dd>
          <small>from IP at join time</small>
        </div>
      </dl>

      <section className="card">
        <div className="card-head">
          <h3 className="m-0">Readings</h3>
          <span className={`live-pill`} data-state={status}><i />{status === "live" ? "Live" : "Reconnecting"}</span>
        </div>
        <LineChart label={`Raw readings for node ${node.id}`} series={series} />
      </section>

      <NodeUptime nodeId={node.id} />

      <div className="chart-grid"><LiveCharts uploads={live.uploads} now={now} title="Uploads" /></div>

      <section className="card">
        <div className="card-head">
          <h3 className="m-0">Uploads</h3>
          <span className="text-sm text-muted">{node.totalUploads.toLocaleString()} total · new ones appear live</span>
        </div>
        <UploadsTable uploads={live.uploads.slice(0, 25)} now={now} fresh={live.fresh} node />
      </section>

      <NodeEvents nodeId={node.id} owner={node.owner} />

      {isOwner && (
        <section className="card">
          <div className="card-head">
            <h3 className="m-0">What this node is for</h3>
            {node.purpose !== "environment" && <Link href="/app/samples" className="text-link text-sm">Record samples →</Link>}
          </div>
          <div className="mt-3"><PurposeEditor nodeId={node.id} purpose={node.purpose} onChange={(purpose) => setNode((current) => (current ? { ...current, purpose } : current))} /></div>
        </section>
      )}

      <NodeOwnership nodeId={node.id} onChain={node.onChain} />

      <section className="card node-card">
        {qr && <Image src={qr} alt="QR code for this node's page" width={140} height={140} unoptimized />}
        <div>
          <p className="text-sm">Wallet <Link href={`/profile/${node.owner}`} className="text-link mono">{short(node.owner)}</Link></p>
          <p className="text-sm text-muted">{node.chip} · firmware {node.firmware}{node.rssi !== null ? ` · Wi-Fi ${node.rssi} dBm` : ""}</p>
          <p className="text-sm text-muted">Joined {new Date(node.createdAt).toLocaleString()}. Readings are signed by the node&apos;s own key and verified on arrival. Raw, uncalibrated values.</p>
        </div>
      </section>
    </div>
  );
}

/** Shown when a node keeps rebooting: its uploads stay in warm-up and can't earn rewards. */
function RestartWarning({ count, reason }: { count: number; reason: string | null }) {
  const advice =
    reason === "brownout"
      ? "The supply voltage is dipping. Power the MQ sensor's heater from a separate 5 V supply (not the ESP32's 5V/VIN pin), use a good USB cable and a charger rated 1 A or more, and keep grounds joined."
      : reason === "panic" || reason === "task_wdt" || reason === "int_wdt" || reason === "wdt"
        ? "The firmware is crashing: firmware before 0.4.1 has a bug that crashes the node right after an upload. Connect the board by USB and choose Add node → A node I already have → Update firmware (your node ID, key, and Wi-Fi are kept)."
        : reason === null
          ? "Install the latest node firmware (Join → Connect board) so the node reports why it restarts. Also check the power: power the MQ heater from a separate 5 V supply."
          : `Last restart reason: ${reason}. Check the power supply and cable first.`;
  return (
    <div className="notice notice--warn" role="status">
      <strong>This node restarted {count} times in the last 15 minutes{reason ? ` (last reason: ${reason})` : ""}.</strong>{" "}
      Readings in the first minute after each restart count as heater warm-up, so they don&apos;t earn rewards. {advice}
    </div>
  );
}
