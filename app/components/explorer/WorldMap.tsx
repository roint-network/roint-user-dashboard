"use client";

import { geoEqualEarth, geoPath } from "d3-geo";
import Link from "@/app/i18n/Link";
import { useMemo, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110m from "world-atlas/land-110m.json";
import type { NodeSummary } from "@/app/api/network/stats/route";

const WIDTH = 960;
const HEIGHT = 470;

const projection = geoEqualEarth().fitExtent(
  [[8, 8], [WIDTH - 8, HEIGHT - 8]],
  { type: "Sphere" },
);
const topology = land110m as unknown as Topology<{ land: GeometryCollection }>;
const LAND_PATH = geoPath(projection)(feature(topology, topology.objects.land)) ?? "";

function worstAir(node: NodeSummary): number | null {
  const scores = Object.values(node.air).map((item) => item.score);
  return scores.length ? Math.min(...scores) : null;
}

/** Live nodes on a world map. Positions are city-level (rounded to ~11 km), never exact. */
export function WorldMap({ nodes }: { nodes: NodeSummary[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const points = useMemo(
    () =>
      nodes
        .filter((node) => node.lat !== null && node.lon !== null)
        .map((node) => {
          const [x, y] = projection([node.lon!, node.lat!]) ?? [0, 0];
          return { node, x, y, air: worstAir(node) };
        })
        // Online nodes last, so one sharing a city with an offline node is never hidden under it.
        .sort((a, b) => Number(a.node.online) - Number(b.node.online)),
    [nodes],
  );
  const hovered = points.find((point) => point.node.id === hover) ?? null;

  return (
    <div className="worldmap">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`World map with ${points.length} ROInt node${points.length === 1 ? "" : "s"}`}>
        <path d={LAND_PATH} className="worldmap__land" />
        {points.map(({ node, x, y, air }) => (
          <Link
            key={node.id}
            href={`/nodes/${node.id}`}
            onPointerEnter={() => setHover(node.id)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(node.id)}
            onBlur={() => setHover(null)}
            aria-label={`Node ${node.name} in ${[node.city, node.country].filter(Boolean).join(", ")}`}
          >
            {node.online && <circle cx={x} cy={y} r="6" className="worldmap__pulse" />}
            <circle cx={x} cy={y} r="14" fill="transparent" />
            <circle
              cx={x}
              cy={y}
              r="5.5"
              className={`${node.online ? (air !== null && air < 70 ? "worldmap__dot worldmap__dot--alert" : "worldmap__dot") : "worldmap__dot worldmap__dot--offline"}${node.simulated ? " worldmap__dot--sim" : ""}`}
            />
          </Link>
        ))}
      </svg>
      {hovered && (
        <div className="worldmap__tip" style={{ left: `${(hovered.x / WIDTH) * 100}%`, top: `${(hovered.y / HEIGHT) * 100}%` }} role="status">
          <strong>{hovered.node.name}</strong>
          <span className="mono">{hovered.node.id}</span>
          <span>{[hovered.node.city, hovered.node.country].filter(Boolean).join(", ")}</span>
          <span>{hovered.node.simulated ? "Test node (simulated) · " : ""}{hovered.node.online ? "Online" : "Offline"} · {hovered.node.sensors.join(" + ")}</span>
          {hovered.air !== null && <span>Air signal {hovered.air}/100</span>}
        </div>
      )}
      {points.length === 0 && <p className="worldmap__empty">No nodes on the map yet. Add your node to be the first dot.</p>}
      <div className="worldmap__legend">
        <span><i className="worldmap__key" /> Online</span>
        <span><i className="worldmap__key worldmap__key--alert" /> Online, elevated air signal</span>
        <span><i className="worldmap__key worldmap__key--offline" /> Offline</span>
        {points.some((point) => point.node.simulated) && <span><i className="worldmap__key worldmap__key--sim" /> Test nodes (simulated)</span>}
      </div>
    </div>
  );
}
