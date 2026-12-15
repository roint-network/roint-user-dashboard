"use client";

import { geoEqualEarth, geoPath } from "d3-geo";
import { useMemo, useState, useSyncExternalStore } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110m from "world-atlas/land-110m.json";
import { useNetworkStats } from "@/app/components/explorer/Explorer";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";
import { format, type Locale } from "@/app/i18n/config";
import type { Messages } from "@/app/i18n/messages";
import { flag, USE_CASES, type Readiness, type UseCase } from "@/app/lib/use-cases";
import { visitorCountry } from "@/app/lib/visitor-country";

// Same projection as the explorer's world map.
const W = 960;
const H = 470;
const projection = geoEqualEarth().fitExtent([[8, 8], [W - 8, H - 8]], { type: "Sphere" });
const topology = land110m as unknown as Topology<{ land: GeometryCollection }>;
const LAND = geoPath(projection)(feature(topology, topology.objects.land)) ?? "";
// The map leaves out Antarctica: no use case there, and it only adds height.
const MAP_TOP = 10;
const MAP_BOTTOM = 410;
const REGIONS = [...new Set(USE_CASES.map((item) => item.region))];
const SECTORS = [...new Set(USE_CASES.map((item) => item.sector))];
const LEVELS: Readiness[] = ["today", "pilot", "future"];
const ORDER: Record<Readiness, number> = { today: 0, pilot: 1, future: 2 };

const noSubscribe = () => () => {};

type SortKey = "country" | "region" | "sector" | "readiness" | "nodes";

type Text = Messages["useCasesPage"];

function Ready({ value, t }: { value: Readiness; t: Text }) {
  return <span className="uc-ready" data-ready={value}>{t.readiness[value].label}</span>;
}

/** Use cases as a small analytics view: totals, filters, a map with a detail panel, breakdowns, and a table. */
export function UseCaseExplorer({ t, locale }: { t: Text; locale: Locale }) {
  const { stats } = useNetworkStats();
  // Country names in the reader's language, from the browser's own data (falls back to English).
  const names = useMemo(() => {
    let display: Intl.DisplayNames | null = null;
    try {
      display = new Intl.DisplayNames([locale, "en"], { type: "region" });
    } catch {
      display = null;
    }
    return new Map(USE_CASES.map((item) => [item.code, (locale === "en" ? item.country : display?.of(item.code)) ?? item.country]));
  }, [locale]);
  const name = (item: UseCase) => names.get(item.code) ?? item.country;
  const text = (item: UseCase) => t.entries[item.code as keyof Text["entries"]] ?? { situation: item.situation, use: item.use };
  const regionName = (region: string) => t.regions[region as keyof Text["regions"]] ?? region;
  const sectorName = (sector: string) => t.sectors[sector as keyof Text["sectors"]] ?? sector;
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string | null>(null);
  const [sector, setSector] = useState<string | null>(null);
  const [level, setLevel] = useState<Readiness | null>(null);
  // The visitor's own country comes first when it's on the list (guessed in the browser), Nepal
  // otherwise; a click picks another.
  const visitor = useSyncExternalStore(noSubscribe, visitorCountry, () => null);
  const own = visitor && USE_CASES.some((item) => item.code === visitor) ? visitor : null;
  const [picked, setSelected] = useState<string | null>(null);
  const selected = picked ?? own ?? "NP";
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "readiness", dir: 1 });

  // Real nodes per country, from the network.
  const nodes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const node of stats?.nodeList ?? []) if (!node.simulated && node.countryCode) counts.set(node.countryCode, (counts.get(node.countryCode) ?? 0) + 1);
    return counts;
  }, [stats]);

  const needle = query.trim().toLowerCase();
  const rows = useMemo(() => {
    const list = USE_CASES.filter((item) =>
      (!region || item.region === region) && (!sector || item.sector === sector) && (!level || item.readiness === level) &&
      (!needle || `${item.country} ${name(item)} ${text(item).situation} ${text(item).use} ${sectorName(item.sector)} ${item.situation} ${item.use}`.toLowerCase().includes(needle)));
    const value = (item: UseCase) => (sort.key === "readiness" ? ORDER[item.readiness] : sort.key === "nodes" ? -(nodes.get(item.code) ?? 0) : sort.key === "country" ? name(item) : sort.key === "region" ? regionName(item.region) : sectorName(item.sector));
    return [...list].sort((a, b) => {
      const [x, y] = [value(a), value(b)];
      return (x < y ? -1 : x > y ? 1 : name(a).localeCompare(name(b), locale)) * sort.dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- name/text/regionName/sectorName derive from locale and t
  }, [region, sector, level, needle, sort, nodes, names, t]);

  const current = USE_CASES.find((item) => item.code === selected) ?? USE_CASES[0]!;
  const visible = new Set(rows.map((item) => item.code));
  const liveNodes = [...nodes.values()].reduce((sum, count) => sum + count, 0);
  const count = (key: Readiness) => USE_CASES.filter((item) => item.readiness === key).length;
  const filtered = Boolean(region || sector || level || needle);

  const setSortKey = (key: SortKey) => setSort((old) => ({ key, dir: old.key === key ? (old.dir === 1 ? -1 : 1) : 1 }));
  const th = (key: SortKey, label: string) => (
    <th aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => setSortKey(key)}>{label}{sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : ""}</button>
    </th>
  );

  return (
    <div className="ucx">
      <div className="ucx-kpis">
        <div className="ucx-kpi"><span>{t.ui.countries}</span><b>{filtered ? `${rows.length} / ${USE_CASES.length}` : USE_CASES.length}</b></div>
        {LEVELS.map((key) => (
          <button key={key} type="button" className="ucx-kpi ucx-kpi--filter" aria-pressed={level === key} onClick={() => setLevel(level === key ? null : key)} title={t.readiness[key].detail}>
            <span><i className="uc-dot" data-ready={key} />{t.readiness[key].label}</span>
            <b>{count(key)}</b>
          </button>
        ))}
        <div className="ucx-kpi"><span><i className="ucx-live" />{t.ui.liveNodes}</span><b>{stats ? liveNodes : "–"}</b></div>
      </div>

      <div className="ucx-tools">
        <label className="ucx-search">
          <span className="sr-only">{t.ui.searchLabel}</span>
          <input type="search" placeholder={t.ui.search} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <Select label={t.ui.region} all={t.ui.allRegions} value={region} onChange={setRegion} options={REGIONS.map((value) => ({ value, label: regionName(value), count: USE_CASES.filter((item) => item.region === value).length }))} />
        <Select label={t.ui.sector} all={t.ui.allSectors} value={sector} onChange={setSector} options={SECTORS.map((value) => ({ value, label: sectorName(value), count: USE_CASES.filter((item) => item.sector === value).length })).sort((x, y) => y.count - x.count)} />
        <span className="ucx-count">{format(rows.length === 1 ? t.ui.countOne : t.ui.countMany, { count: rows.length })}</span>
        {filtered && <button type="button" className="ucx-reset" onClick={() => { setQuery(""); setRegion(null); setSector(null); setLevel(null); }}>{t.ui.reset}</button>}
      </div>

      <div className="ucx-main">
        <figure className="ucx-map">
          <svg viewBox={`0 ${MAP_TOP} ${W} ${MAP_BOTTOM - MAP_TOP}`} role="img" aria-label={format(t.ui.mapLabel, { count: rows.length })}>
            <path d={LAND} className="worldmap__land" />
            {USE_CASES.map((item) => {
              const [x, y] = projection(item.at) ?? [0, 0];
              const on = visible.has(item.code);
              const active = item.code === current.code;
              return (
                <g key={item.code} className="ucx-pin" data-ready={item.readiness} data-dim={!on || undefined} data-active={active || undefined}>
                  {active && <circle cx={x} cy={y} r="18" className="ucx-pin__ring" />}
                  <circle cx={x} cy={y} r={active ? 8 : 6} className="ucx-pin__dot" onClick={() => setSelected(item.code)} />
                  <title>{name(item)}</title>
                </g>
              );
            })}
          </svg>
          <figcaption className="ucx-legend">
            {LEVELS.map((key) => <span key={key}><i className="uc-dot" data-ready={key} />{t.readiness[key].label}</span>)}
          </figcaption>
        </figure>

        <aside className="ucx-detail" aria-live="polite">
          <div className="ucx-detail__head">
            <span className="ucx-flag" aria-hidden="true">{flag(current.code)}</span>
            <div>
              <h3>{name(current)}{current.code === own && <span className="ucx-yours">{t.ui.yourCountry}</span>}</h3>
              <small>{regionName(current.region)} · {sectorName(current.sector)}</small>
            </div>
          </div>
          <p className="ucx-detail__ready"><Ready value={current.readiness} t={t} /><span>{t.readiness[current.readiness].detail}</span></p>
          <dl className="ucx-facts">
            <div><dt>{t.ui.situation}</dt><dd>{text(current).situation}</dd></div>
            <div><dt>{t.ui.helps}</dt><dd>{text(current).use}</dd></div>
            <div><dt>{t.ui.liveNodes}</dt><dd>{stats ? (nodes.get(current.code) ?? 0) : "–"}{!nodes.get(current.code) && stats ? ` · ${t.ui.beFirst}` : ""}</dd></div>
          </dl>
          <a className="button button--brand" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(format(t.ui.pilotSubject, { country: name(current) }))}`}>{format(t.ui.pilotIn, { country: name(current) })}</a>
        </aside>
      </div>

      <div className="ucx-table">
        <table>
          <thead>
            <tr>{th("country", t.ui.country)}{th("region", t.ui.region)}<th>{t.ui.situation}</th><th>{t.ui.helps}</th>{th("sector", t.ui.sector)}{th("readiness", t.ui.readiness)}{th("nodes", t.ui.nodes)}</tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.code} data-active={item.code === current.code || undefined} onClick={() => setSelected(item.code)}>
                <td><button type="button" className="ucx-country" onClick={() => setSelected(item.code)}><span aria-hidden="true">{flag(item.code)}</span>{name(item)}</button></td>
                <td>{regionName(item.region)}</td>
                <td>{text(item).situation}</td>
                <td>{text(item).use}</td>
                <td>{sectorName(item.sector)}</td>
                <td><Ready value={item.readiness} t={t} /></td>
                <td className="ucx-num">{stats ? (nodes.get(item.code) ?? 0) : "–"}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="ucx-empty">{t.ui.empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Select({ label, all, value, onChange, options }: { label: string; all: string; value: string | null; onChange: (value: string | null) => void; options: { value: string; label: string; count: number }[] }) {
  return (
    <label className="ucx-select" data-active={value ? true : undefined}>
      <span className="sr-only">{label}</span>
      <select value={value ?? ""} onChange={(event) => onChange(event.target.value || null)}>
        <option value="">{all}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label} ({option.count})</option>)}
      </select>
    </label>
  );
}
