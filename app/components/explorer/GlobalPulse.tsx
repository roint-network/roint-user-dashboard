"use client";

import { useRef, useState } from "react";
import { useNetworkStats } from "@/app/components/explorer/Explorer";
import { WorldMap } from "@/app/components/explorer/WorldMap";
import { useLocale, useMessages } from "@/app/i18n/client";
import Link from "@/app/i18n/Link";
import en from "@/app/i18n/messages/en.json";
import { formatReward } from "@/app/lib/rewards";
import type { LiveUpload } from "@/app/lib/live";
import { useLiveStream } from "@/app/lib/use-live";

type Arrival = { key: number; name: string; place: string; ts: string };

/**
 * The home page's live network: the explorer's world map of real nodes, a ticker of signed uploads as
 * they arrive (from the live stream), and the network totals. Positions are city-level, never exact.
 */
export function GlobalPulse({ title, lead, eyebrow, uploadLabel }: { title: string; lead: string; eyebrow: string; uploadLabel: string }) {
  const { stats, refresh } = useNetworkStats();
  const t = useMessages()?.live ?? en.live;
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  const [arrivals, setArrivals] = useState<Arrival[]>([]);
  const counter = useRef(0);

  const { status } = useLiveStream({
    onUpload: (upload: LiveUpload) => {
      refresh();
      if (upload.nodeSimulated) return;
      const key = ++counter.current;
      setArrivals((list) => [{ key, name: upload.nodeName, place: [upload.city, upload.country].filter(Boolean).join(", "), ts: upload.ts }, ...list].slice(0, 3));
    },
    onActivity: refresh,
    onAnchor: refresh,
  });

  const all = stats?.nodeList ?? [];
  const real = all.filter((node) => !node.simulated);
  // Simulated nodes only reach this page while the demo network is on; they are counted apart.
  const demo = all.length - real.length;
  const tiles: { label: string; value: string | undefined; live?: boolean; note?: string }[] = [
    { label: t.nodes, value: stats ? n(stats.nodes - stats.simulatedNodes) : undefined, note: demo ? `+ ${n(demo)} simulated test ${demo === 1 ? "node" : "nodes"}` : undefined },
    { label: t.onlineNow, value: stats ? n(stats.online - stats.simulatedOnline) : undefined, live: true },
    { label: t.contributors, value: stats ? n(new Set(real.map((node) => node.owner)).size) : undefined },
    { label: t.countries, value: stats ? n(new Set(real.map((node) => node.countryCode).filter(Boolean)).size) : undefined },
    { label: t.validUploads, value: stats ? n(stats.realValidUploads24h) : undefined },
    { label: t.rewarded, value: stats ? formatReward(stats.rewardUnitsTotal) : undefined },
  ];

  return (
    <div className="pulse">
      <div className="pulse__head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p>{lead}</p>
        </div>
        <span className="pulse__status" data-live={status === "live" || undefined}>
          <i aria-hidden="true" />{status === "live" ? t.liveBadge : "…"}
        </span>
      </div>

      <div className="pulse__map">
        <WorldMap nodes={all} />

        <ol className="pulse__feed" aria-live="polite">
          {arrivals.map((item) => (
            <li key={item.key}>
              <i aria-hidden="true" />
              <span><b>{item.name}</b>{item.place && <small>{item.place}</small>}</span>
              <em>{uploadLabel} ✓</em>
            </li>
          ))}
        </ol>
        <Link href="/explorer" className="pulse__open">{t.openExplorer}</Link>
      </div>

      <dl className="pulse__stats">
        {tiles.map((tile) => (
          <div key={tile.label}>
            <dt>{tile.live && <i className="pulse__dot" aria-hidden="true" />}{tile.label}</dt>
            <dd>{tile.value ?? "–"}{tile.note && <small>{tile.note}</small>}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

