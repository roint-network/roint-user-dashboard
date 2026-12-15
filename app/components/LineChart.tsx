"use client";

import { useMemo, useState } from "react";
import { useChartWidth } from "./useChartWidth";
import { useInBrowser } from "./useInBrowser";

export type ChartSeries = {
  name: string;
  /** CSS color, e.g. "var(--chart-1)". Assigned per entity, never by rank. */
  color: string;
  points: { t: string; v: number }[];
};

const MAX_WIDTH = 720;
const HEIGHT = 220;
const PAD = { top: 12, right: 72, bottom: 26, left: 44 };

function axisLabel(iso: string, format: "time" | "date"): string {
  return format === "date"
    ? new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" })
    : new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Raw ADC over time on one shared 0–4095 axis, with crosshair tooltip, legend, and table view. */
export function LineChart({
  series,
  label,
  yMax = 4095,
  xFormat = "time",
}: {
  series: ChartSeries[];
  label: string;
  yMax?: number;
  xFormat?: "time" | "date";
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [chartRef, width] = useChartWidth(MAX_WIDTH);
  // Times are formatted in the visitor's time zone, so only in the browser.
  const inBrowser = useInBrowser();
  const times = useMemo(
    () => [...new Set(series.flatMap((item) => item.points.map((point) => point.t)))].sort(),
    [series],
  );

  if (times.length === 0) {
    return <p className="chart__empty">No readings yet. Data appears here as soon as a node uploads.</p>;
  }

  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) => PAD.left + (times.length < 2 ? innerW / 2 : (index / (times.length - 1)) * innerW);
  const y = (value: number) => PAD.top + innerH - (Math.min(yMax, Math.max(0, value)) / yMax) * innerH;
  const ticks = [0, yMax / 2, yMax].map(Math.round);
  const valueAt = (item: ChartSeries, index: number) => item.points.find((point) => point.t === times[index])?.v;

  function onMove(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const relative = ((event.clientX - box.left) / box.width) * width;
    const ratio = (relative - PAD.left) / innerW;
    setHoverIndex(Math.min(times.length - 1, Math.max(0, Math.round(ratio * (times.length - 1)))));
  }

  return (
    <figure className="chart" aria-label={label}>
      {series.length > 1 && (
        <figcaption className="chart__legend">
          {series.map((item) => (
            <span key={item.name}><i style={{ background: item.color }} />{item.name}</span>
          ))}
        </figcaption>
      )}
      <div className="chart__plot">
        <svg ref={chartRef} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setHoverIndex(null)}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="chart__grid" />
              <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" className="chart__axis">{tick}</text>
            </g>
          ))}
          <text x={PAD.left} y={HEIGHT - 6} className="chart__axis">{inBrowser && axisLabel(times[0]!, xFormat)}</text>
          <text x={width - PAD.right} y={HEIGHT - 6} textAnchor="end" className="chart__axis">{inBrowser && axisLabel(times.at(-1)!, xFormat)}</text>
          {series.map((item) => {
            const path = times
              .map((time, index) => {
                const value = valueAt(item, index);
                return value === undefined ? null : `${x(index)},${y(value)}`;
              })
              .filter(Boolean)
              .join(" ");
            const lastIndex = times.findLastIndex((_, index) => valueAt(item, index) !== undefined);
            const lastValue = lastIndex >= 0 ? valueAt(item, lastIndex) : undefined;
            return (
              <g key={item.name}>
                <polyline points={path} fill="none" stroke={item.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                {lastValue !== undefined && (
                  <>
                    <circle cx={x(lastIndex)} cy={y(lastValue)} r="4" fill={item.color} stroke="var(--surface)" strokeWidth="2" />
                    <text x={x(lastIndex) + 10} y={y(lastValue) + 4} className="chart__direct">{item.name}</text>
                  </>
                )}
              </g>
            );
          })}
          {hoverIndex !== null && (
            <line x1={x(hoverIndex)} x2={x(hoverIndex)} y1={PAD.top} y2={PAD.top + innerH} className="chart__crosshair" />
          )}
        </svg>
        {hoverIndex !== null && (
          <div
            className="chart__tooltip"
            style={{ left: `${(x(hoverIndex) / width) * 100}%` }}
            role="status"
          >
            <strong>{xFormat === "date" ? new Date(times[hoverIndex]!).toLocaleDateString() : new Date(times[hoverIndex]!).toLocaleTimeString()}</strong>
            {series.map((item) => {
              const value = valueAt(item, hoverIndex);
              return (
                <span key={item.name}>
                  <i style={{ background: item.color }} />
                  {item.name}: {value ?? "—"}
                </span>
              );
            })}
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
            {times.slice(-20).map((time) => (
              <tr key={time}>
                <td>{inBrowser && (xFormat === "date" ? new Date(time).toLocaleDateString() : new Date(time).toLocaleTimeString())}</td>
                {series.map((item) => <td key={item.name}>{item.points.find((point) => point.t === time)?.v ?? "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export const SENSOR_COLORS: Record<string, string> = {
  "MQ-135": "var(--chart-1)",
  "MQ-3": "var(--chart-2)",
};
