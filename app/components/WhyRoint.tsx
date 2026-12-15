// "Why ROInt" on the home page: the problem, an illustration of local smells around the world feeding
// one open dataset, and what a simple node contributes. The globe uses real land shapes; the smell
// pins are illustrative places, not nodes.
import { geoOrthographic, geoPath } from "d3-geo";
import type { ReactNode } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110m from "world-atlas/land-110m.json";
import { SensorIcon } from "@/app/components/icons";
import type { Messages } from "@/app/i18n/messages";

const CX = 270;
const CY = 190;
const R = 132;
const projection = geoOrthographic().rotate([-48, -22]).scale(R).translate([CX, CY]).clipAngle(90);
const topology = land110m as unknown as Topology<{ land: GeometryCollection }>;
const path = geoPath(projection);
const LAND = path(feature(topology, topology.objects.land)) ?? "";
const GRATICULE = [-60, -30, 0, 30, 60].map((lat) => path({ type: "LineString", coordinates: Array.from({ length: 73 }, (_, i) => [i * 5 - 180, lat]) }) ?? "");

/** Line icons drawn in a 24×24 box, one per smell, in the same style as the site's icons. */
const SMELL_ICONS: Record<string, ReactNode> = {
  coffee: <><path d="M5 10h11v3.5A5.5 5.5 0 0 1 10.5 19h0A5.5 5.5 0 0 1 5 13.5V10Z" /><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M8.5 3.5c-.8 1 .8 2-.1 3.4M12 3.5c-.8 1 .8 2-.1 3.4" /></>,
  spices: <><path d="M14.5 7.5c2.7.3 4.5 2.3 4.5 5 0 4.8-5 8-11 8 2.6-1.8 3.8-4.6 3.8-7.6 0-3 .9-5.6 2.7-5.4Z" /><path d="M14.5 7.5c0-2 .8-3.5 2.8-4" /></>,
  rain: <><path d="M7 14.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17.2 8a3.3 3.3 0 0 1 .3 6.5H7Z" /><path d="M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" /></>,
  traffic: <><path d="M5 15.5v-3.5l2-5h10l2 5v3.5" /><path d="M3.5 15.5h17v2.5h-17z" /><path d="M5 12h14" /><path d="M7.5 18v1.5M16.5 18v1.5" /></>,
  market: <><path d="M3.5 10h17l-1.6 9.5H5.1L3.5 10Z" /><path d="m8 10 3.2-6M16 10l-3.2-6" /><path d="M9 13.5v3M12 13.5v3M15 13.5v3" /></>,
  flowers: <><path d="M7.5 5.5 10 8l2-4 2 4 2.5-2.5V10a4.5 4.5 0 0 1-9 0V5.5Z" /><path d="M12 14.5V20.5" /><path d="M12 18c-1.2-1.8-3-2.4-4.6-2 .4 1.8 2.3 2.8 4.6 2Z" /></>,
};
// Where each smell sits (lon, lat), in the order of the messages' `smells`. Illustrative places.
const PINS: { at: [number, number]; icon: keyof typeof SMELL_ICONS }[] = [
  { at: [38.7, 9.0], icon: "coffee" },
  { at: [76.3, 9.9], icon: "spices" },
  { at: [85.3, 27.7], icon: "rain" },
  { at: [31.2, 30.0], icon: "traffic" },
  { at: [28.9, 41.0], icon: "market" },
  { at: [4.9, 52.4], icon: "flowers" },
];
// Where each chip goes around the globe (it points at its pin).
const CHIPS: [number, number][] = [[18, 300], [372, 318], [404, 92], [20, 168], [30, 74], [190, 18]];

function WhyArt({ text }: { text: Messages["home"]["why"] }) {
  const datasetWidth = Math.min(500, Math.max(224, text.dataset.length * 8.6 + 48));
  return (
    <svg className="why__art" viewBox="0 0 540 470" role="img" aria-label={text.artLabel}>
      <title>{text.artLabel}</title>
      <defs>
        <radialGradient id="why-ocean" cx=".38" cy=".32" r=".8">
          <stop offset="0" className="why__ocean-a" />
          <stop offset="1" className="why__ocean-b" />
        </radialGradient>
        <linearGradient id="why-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2EF2C1" /><stop offset="1" stopColor="#8B7CFF" /></linearGradient>
      </defs>
      <circle cx={CX} cy={CY} r={R + 26} className="why__halo" />
      <circle cx={CX} cy={CY} r={R} fill="url(#why-ocean)" className="why__globe" />
      {GRATICULE.map((d, i) => <path key={i} d={d} className="why__grid" />)}
      <path d={LAND} className="why__land" />

      {PINS.map((pin, i) => {
        const [px, py] = projection(pin.at) ?? [CX, CY];
        const label = text.smells[i]!;
        const width = 44 + label.length * 7.2;
        // Long translations still fit: keep the chip inside the picture.
        const cx = Math.max(6, Math.min(CHIPS[i]![0], 534 - width));
        const cy = CHIPS[i]![1];
        const anchorX = cx + width / 2;
        return (
          <g key={label}>
            <path d={`M${px} ${py} L ${anchorX} ${cy + 17}`} className="why__wire" style={{ animationDelay: `${i * 0.35}s` }} />
            <circle cx={px} cy={py} r="5" className="why__pin" />
            <circle cx={px} cy={py} r="5" className="why__ping" style={{ animationDelay: `${i * 0.35}s` }} />
            <g transform={`translate(${cx} ${cy})`}>
              <rect width={width} height="34" rx="17" className="why__chip" />
              <circle cx="18" cy="17" r="12" className="why__chip-dot" />
              <g transform="translate(9.6 8.6) scale(.7)" className="why__chip-icon">{SMELL_ICONS[pin.icon]}</g>
              <text x="38" y="22" className="why__chip-text">{label}</text>
            </g>
          </g>
        );
      })}

      {/* everything flows into one open dataset, used by researchers everywhere */}
      <path d={`M${CX} ${CY + R} V ${CY + R + 40}`} className="why__flow" />
      <g transform={`translate(${CX} ${CY + R + 62})`}>
        <rect x={-datasetWidth / 2} y="-22" width={datasetWidth} height="44" rx="22" fill="url(#why-grad)" />
        <text y="6" textAnchor="middle" className="why__dataset">{text.dataset}</text>
      </g>
      <text x={CX} y={CY + R + 110} textAnchor="middle" className="why__formats">CSV · Parquet · API · CC BY 4.0</text>
      <text x={CX} y={CY + R + 132} textAnchor="middle" className="why__people-label">{text.researchers}</text>
    </svg>
  );
}

const STATUS = ["live", "live", "next", "live"] as const;
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const CARD_ICONS = [
  <SensorIcon key="gas" />,
  <svg key="events" width="24" height="24" viewBox="0 0 24 24" {...stroke}><path d="M3 12h4l2.5-6 5 12 2.5-6h4" /></svg>,
  <svg key="climate" width="24" height="24" viewBox="0 0 24 24" {...stroke}><path d="M10 14.8V5a2 2 0 1 1 4 0v9.8a4 4 0 1 1-4 0Z" /><path d="M12 9v7" /></svg>,
  <svg key="open" width="24" height="24" viewBox="0 0 24 24" {...stroke}><ellipse cx="12" cy="6" rx="7" ry="2.5" /><path d="M5 6v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-6" /></svg>,
];

export function WhyRoint({ text }: { text: Messages["home"]["why"] }) {
  return (
    <section className="section why" id="why" aria-labelledby="why-title">
      <div className="container">
        <div className="why__top">
          <div>
            <p className="eyebrow">{text.eyebrow}</p>
            <h2 id="why-title">{text.title}</h2>
            <p className="why__lead">{text.lead}</p>
            <ol className="why__problems">
              {text.problems.map((item, index) => (
                <li key={item.title}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <div><h3>{item.title}</h3><p>{item.detail}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <WhyArt text={text} />
        </div>

        <h3 className="why__answer">{text.answerTitle}</h3>
        <ul className="why__cards">
          {text.answers.map((item, index) => (
            <li key={item.title} data-status={STATUS[index]}>
              <div className="why__card-top">
                <span className="icon-tile" aria-hidden="true">{CARD_ICONS[index]}</span>
                {STATUS[index] === "next" && <span className="badge badge--beta">{text.next}</span>}
              </div>
              <h4>{item.title}</h4>
              <p>{item.detail}</p>
            </li>
          ))}
        </ul>
        <p className="why__note">{text.note}</p>
      </div>
    </section>
  );
}
