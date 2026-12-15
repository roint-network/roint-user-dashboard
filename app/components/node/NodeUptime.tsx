"use client";

import { useEffect, useState } from "react";
import { useNow } from "@/app/lib/use-live";
import { formatDuration, resetReasonLabel, type Run, type Timeline } from "@/app/lib/uptime";

type Range = "24h" | "7d" | "30d" | "all";
type UptimeData = Timeline & { range: Range; joinedAt: number; lastSeenAt: number | null };

const RANGES: [Range, string][] = [["24h", "24h"], ["7d", "7d"], ["30d", "30d"], ["all", "All time"]];

function when(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function startLabel(run: Run, previous: Run | undefined, reason: string | null): string {
  if (run.clipped) return "Already running when this range starts";
  switch (run.startKind) {
    case "first": return "First upload";
    case "restart": return `Board restarted: ${resetReasonLabel(reason)}`;
    case "reconnect": return "Connection came back (board kept running)";
    default: return previous ? "Came back (cause not recorded for older data)" : "First upload";
  }
}

/** When the node ran, for how long, when it stopped, and why it came back. */
export function NodeUptime({ nodeId }: { nodeId: string }) {
  const [range, setRange] = useState<Range>("24h");
  const [data, setData] = useState<UptimeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = useNow(1000);

  useEffect(() => {
    let active = true;
    const load = () =>
      fetch(`/api/nodes/${nodeId}/uptime?range=${range}`, { cache: "no-store" })
        .then(async (response) => {
          const body = (await response.json()) as UptimeData & { error?: string };
          if (!active) return;
          if (!response.ok) throw new Error(body.error ?? "Could not load the run history.");
          setData(body);
          setError(null);
        })
        .catch((loadError: unknown) => active && setError(loadError instanceof Error ? loadError.message : "Could not load the run history."));
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [nodeId, range]);

  const runs = data?.runs ?? [];
  const current = runs.at(-1);
  const running = Boolean(current?.running);
  const span = data ? data.to - data.from : 1;
  const pos = (ms: number) => `${Math.min(100, Math.max(0, ((ms - (data?.from ?? 0)) / span) * 100))}%`;
  const width = (a: number, b: number) => `${Math.max(0.25, ((b - a) / span) * 100)}%`;
  const reasonAt = (run: Run) => data?.restarts.find((event) => event.afterStop && Math.abs(event.at - (run.bootedAt ?? run.start)) < 2 * 60 * 1000)?.reason ?? null;

  return (
    <section className="card min-w-0">
      <div className="card-head">
        <h3 className="m-0">Run history</h3>
        <div className="segmented" role="tablist" aria-label="Time range">
          {RANGES.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={range === key} onClick={() => setRange(key)}>{label}</button>
          ))}
        </div>
      </div>
      {error && <p className="notice notice--warn mt-3" role="alert">{error}</p>}
      {!data && !error && <p className="mt-3 text-sm text-muted">Loading run history…</p>}
      {data && (
        <>
          <dl className="metrics metrics--6 mt-3">
            <div>
              <dt><span className={running ? "badge badge--live" : "badge badge--planned"}>{running ? "Running" : "Stopped"}</span></dt>
              <dd className="text-xl">{current ? formatDuration(running ? now - current.start : now - current.end) : "—"}</dd>
              <small>{current ? (running ? `since ${when(current.start)}` : `since ${when(current.end)}`) : "no uploads in this range"}</small>
            </div>
            <div>
              <dt>Board on for</dt>
              <dd className="text-xl">{running && current?.bootedAt ? formatDuration(now - current.bootedAt) : "—"}</dd>
              <small>{running && current?.bootedAt ? `powered on ${when(current.bootedAt)}` : "reported by firmware once it uploads again"}</small>
            </div>
            <div>
              <dt>Uptime</dt>
              <dd className="text-xl">{data.uptime === null ? "—" : `${(data.uptime * 100).toFixed(1)}%`}</dd>
              <small>{formatDuration(data.onlineMs)} running</small>
            </div>
            <div>
              <dt>Stops</dt>
              <dd className="text-xl">{data.stops}</dd>
              <small>gaps over {formatDuration(data.gapMs)}</small>
            </div>
            <div>
              <dt>Restarts</dt>
              <dd className="text-xl">{data.restarts.length}</dd>
              <small>{data.restarts.at(-1) ? `last ${when(data.restarts.at(-1)!.at)}` : "none in this range"}</small>
            </div>
            <div>
              <dt>Longest run</dt>
              <dd className="text-xl">{formatDuration(data.longestMs)}</dd>
              <small>joined {new Date(data.joinedAt).toLocaleDateString()}</small>
            </div>
          </dl>

          <div className="uptime-bar mt-4" role="img" aria-label={`Running ${formatDuration(data.onlineMs)} of the selected range, ${data.stops} stops, ${data.restarts.length} restarts`}>
            {runs.map((run) => (
              <span key={run.start} className="uptime-bar__run" data-running={run.running} style={{ left: pos(run.start), width: width(run.start, run.end) }} title={`Ran ${formatDuration(run.end - run.start)}: ${when(run.start)} → ${run.running ? "now" : when(run.end)}`} />
            ))}
            {data.restarts.map((event) => (
              <i key={event.at} className="uptime-bar__restart" style={{ left: pos(event.at) }} title={`Restart ${when(event.at)}: ${resetReasonLabel(event.reason)}`} />
            ))}
          </div>
          <div className="uptime-axis"><span>{when(data.from)}</span><span>now</span></div>
          <p className="uptime-legend"><span><i className="uptime-key uptime-key--run" />Running</span><span><i className="uptime-key" />Stopped</span><span><i className="uptime-key uptime-key--restart" />Restart</span></p>

          {runs.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No uploads in this range.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Started</th><th>Stopped</th><th>Ran for</th><th>How it started</th><th>Then</th><th>Uploads</th></tr></thead>
                <tbody>
                  {runs.map((run, index) => ({ run, index })).reverse().map(({ run, index }) => {
                    const next = runs[index + 1];
                    return (
                      <tr key={run.start}>
                        <td className="mono">{when(run.start)}</td>
                        <td className="mono">{run.running ? <span className="badge badge--live">Running</span> : when(run.end)}</td>
                        <td className="mono">{formatDuration((run.running ? now : run.end) - run.start)}</td>
                        <td>{startLabel(run, runs[index - 1], reasonAt(run))}{run.restarts > 0 && <small className="block text-muted">+{run.restarts} quick restart{run.restarts > 1 ? "s" : ""} without a gap</small>}</td>
                        <td className="text-muted">{run.running ? "—" : next ? `Off ${formatDuration(next.start - run.end)}` : `Off for ${formatDuration(now - run.end)} so far`}</td>
                        <td className="mono">{run.uploads.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 mb-0 text-xs text-muted">
            A stop is a gap of more than {formatDuration(data.gapMs)} between readings{data.intervalMs ? ` (this node uploads about every ${formatDuration(data.intervalMs)})` : ""}. If the board kept the same boot after a gap, only its Wi-Fi or internet was down. Readings it buffered offline are counted at the time they were measured.
          </p>
        </>
      )}
    </section>
  );
}
