"use client";

import Link from "@/app/i18n/Link";
import { useEffect, useState } from "react";
import { NodeBadge } from "@/app/components/node/NodeAvatar";
import { ago, flag } from "@/app/components/explorer/Explorer";

type State = { node: string; sensor: string; anomalous: boolean; z: number; ratio: number; since: string | null; name: string; avatar: string | null; simulated: boolean; place: { city: string | null; country: string | null; countryCode: string | null } };

/** Nodes whose air is unusual right now (AI module air-anomaly), strongest first. */
export function UnusualAir({ now }: { now: number }) {
  const [rows, setRows] = useState<State[] | null>(null);
  const [judged, setJudged] = useState(0);
  useEffect(() => {
    let active = true;
    const load = () =>
      fetch("/api/network/anomalies?all=true", { cache: "no-store" })
        .then((response) => response.json() as Promise<{ data?: State[] }>)
        .then((body) => {
          if (!active || !body.data) return;
          setJudged(body.data.length);
          setRows(body.data.filter((item) => item.anomalous));
        })
        .catch(() => active && setRows([]));
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);
  const docs = <Link href="/developers/reference/ai#listAnomalies" className="text-sm text-link">AI module air-anomaly →</Link>;
  // Nothing unusual: one quiet line, not a card.
  if (!rows || rows.length === 0) {
    return (
      <div className="ex-air" data-state={!rows ? "loading" : judged ? "ok" : "idle"}>
        <i aria-hidden="true" />
        <p>
          <b>{!rows ? "Checking the air…" : judged ? "Air is normal everywhere" : "No sensors to check yet"}</b>
          <span>{judged ? ` · all ${judged} sensors within their usual range, each node compared with its own last two hours` : " · each node is compared with its own last two hours"}</span>
        </p>
        {docs}
      </div>
    );
  }
  return (
    <section className="card">
      <div className="card-head">
        <h3 className="m-0">Unusual air now</h3>
        {docs}
      </div>
      <p className="mt-1 text-sm text-muted">Each node compared with its own last two hours. {rows.length} of {judged} sensors unusual.</p>
      <ul className="anomaly-list">
        {rows.slice(0, 6).map((row) => (
          <li key={`${row.node}-${row.sensor}`}>
            <NodeBadge id={row.node} name={row.name} avatar={row.avatar ?? "nose"} simulated={row.simulated} size={24} />
            <span className="text-sm text-muted">{flag(row.place.countryCode)} {row.place.city ?? "—"}</span>
            <span className="anomaly-list__value"><b>×{row.ratio.toFixed(2)}</b> {row.sensor}</span>
            <span className="text-sm text-muted">{row.since ? `for ${ago(row.since, now)}` : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
