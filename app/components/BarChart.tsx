"use client";

import { useState } from "react";
import { useChartWidth } from "./useChartWidth";
import { useInBrowser } from "./useInBrowser";

export type BarSeries = { name: string; color: string };
export type BarDatum = { t: string; values: number[] };

const MAX_WIDTH = 720;
const HEIGHT = 200;
const PAD = { top: 12, right: 12, bottom: 26, left: 44 };
const GAP = 2;

function label(iso: string, format: "time" | "date" | "seconds") {
  const date = new Date(iso);
  if (format === "date") return date.toLocaleDateString([], { month: "short", day: "numeric" });
  if (format === "seconds") return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Rectangle with only its top corners rounded, so stacked bars stay anchored to the baseline. */
function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + radius}Q${x},${y} ${x + radius},${y}H${x + w - radius}Q${x + w},${y} ${x + w},${y + radius}V${y + h}Z`;
}

function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

/**
 * Stacked vertical bars over time (first series at the bottom), one shared axis, with a
 * hover tooltip, a legend for two or more series, and a table view.
 */
export function BarChart({
  series,
  data,
  ariaLabel,
  xFormat = "time",
  format = (value: number) => value.toLocaleString(),
}: {
  series: BarSeries[];
  data: BarDatum[];
  ariaLabel: string;
  xFormat?: "time" | "date" | "seconds";
  format?: (value: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [chartRef, width] = useChartWidth(MAX_WIDTH);
  // Times are formatted in the visitor's time zone, so only in the browser.
  const inBrowser = useInBrowser();
  const total = (datum: BarDatum) => datum.values.reduce((sum, value) => sum + value, 0);
  const max = niceMax(Math.max(0, ...data.map(total)));
  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(1, data.length);
  const barW = Math.max(2, Math.min(28, slot * 0.7));
  const y = (value: number) => PAD.top + innerH - (value / max) * innerH;
  const hovered = hover !== null ? data[hover] : null;

  return (
    <figure className="chart" aria-label={ariaLabel}>
      {series.length > 1 && (
        <figcaption className="chart__legend">
          {series.map((item) => (
            <span key={item.name}><i style={{ background: item.color }} />{item.name}</span>
          ))}
        </figcaption>
      )}
      <div className="chart__plot">
        <svg
          ref={chartRef}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={ariaLabel}
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const at = ((event.clientX - box.left) / box.width) * width - PAD.left;
            setHover(at < 0 || at > innerW ? null : Math.min(data.length - 1, Math.floor(at / slot)));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {[0, max / 2, max].map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="chart__grid" />
              <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" className="chart__axis">{format(tick)}</text>
            </g>
          ))}
          {data.length > 0 && (
            <>
              <text x={PAD.left} y={HEIGHT - 6} className="chart__axis">{inBrowser && label(data[0]!.t, xFormat)}</text>
              <text x={width - PAD.right} y={HEIGHT - 6} textAnchor="end" className="chart__axis">{inBrowser && label(data.at(-1)!.t, xFormat)}</text>
            </>
          )}
          {data.map((datum, index) => {
            const x = PAD.left + index * slot + (slot - barW) / 2;
            let base = 0;
            const top = datum.values.findLastIndex((value) => value > 0);
            return (
              <g key={datum.t} opacity={hover === null || hover === index ? 1 : 0.55}>
                {hover === index && <rect x={PAD.left + index * slot} y={PAD.top} width={slot} height={innerH} className="chart__band" />}
                {datum.values.map((value, part) => {
                  if (value <= 0) return null;
                  const y0 = y(base);
                  base += value;
                  const y1 = y(base);
                  // A 2px surface gap between stacked segments.
                  const height = Math.max(1, y0 - y1 - (part > 0 ? GAP : 0));
                  return part === top ? (
                    <path key={part} d={topRounded(x, y1, barW, height, 4)} fill={series[part]!.color} />
                  ) : (
                    <rect key={part} x={x} y={y1} width={barW} height={height} fill={series[part]!.color} />
                  );
                })}
              </g>
            );
          })}
        </svg>
        {hovered && hover !== null && (
          <div className="chart__tooltip" style={{ left: `${((PAD.left + (hover + 0.5) * slot) / width) * 100}%` }} role="status">
            <strong>{label(hovered.t, xFormat === "date" ? "date" : "seconds")}</strong>
            {series.map((item, part) => (
              <span key={item.name}><i style={{ background: item.color }} />{item.name}: {format(hovered.values[part] ?? 0)}</span>
            ))}
          </div>
        )}
      </div>
      <details className="chart__table">
        <summary>View as table</summary>
        <table>
          <thead>
            <tr><th>Time</th>{series.map((item) => <th key={item.name}>{item.name}</th>)}</tr>
          </thead>
          <tbody>
            {data.slice(-20).map((datum) => (
              <tr key={datum.t}>
                <td>{inBrowser && label(datum.t, xFormat === "date" ? "date" : "seconds")}</td>
                {series.map((item, part) => <td key={item.name}>{format(datum.values[part] ?? 0)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Ranked horizontal bars for one measure, values labelled directly. */
export function HBarList({ rows, format = (value: number) => value.toLocaleString(), empty }: { rows: { label: string; value: number; href?: string }[]; format?: (value: number) => string; empty: string }) {
  if (rows.length === 0) return <p className="chart__empty">{empty}</p>;
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="hbars">
      {rows.map((row) => (
        <li key={row.label}>
          <span className="hbars__label">{row.label}</span>
          <span className="hbars__track"><i style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }} /></span>
          <span className="hbars__value">{format(row.value)}</span>
        </li>
      ))}
    </ul>
  );
}
