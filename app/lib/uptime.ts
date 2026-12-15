/**
 * A node's run history from its uploads: when it ran, for how long, when it stopped, and
 * whether each stop was the board itself (a restart: new boot ID) or only its connection
 * (same boot ID after the gap, so the board kept running while Wi-Fi or internet was down).
 */

export type UptimePoint = { ts: number; bootId?: string | null; uptimeMs?: number | null; resetReason?: string | null };
export type BootRecord = { at: number; reason: string | null };

/** How a run began: the first upload seen, a board restart, or the connection coming back. */
export type RunStart = "first" | "restart" | "reconnect" | "unknown";

export type Run = {
  start: number;
  end: number;
  uploads: number;
  startKind: RunStart;
  /** When the board powered on, from its own uptime counter (firmware 0.2.1+). */
  bootedAt: number | null;
  /** True while the node is still uploading. */
  running: boolean;
  /** The run started before the selected range. */
  clipped: boolean;
  /** Restarts that happened inside this run without a noticeable gap. */
  restarts: number;
};

export type RestartEvent = { at: number; reason: string | null; afterStop: boolean };

export type Timeline = {
  from: number;
  to: number;
  /** An upload gap longer than this counts as the node being stopped. */
  gapMs: number;
  intervalMs: number | null;
  runs: Run[];
  restarts: RestartEvent[];
  onlineMs: number;
  /** Share of the observed span (from joining or range start, whichever is later) the node ran. */
  uptime: number | null;
  stops: number;
  longestMs: number;
};

const MIN_GAP_MS = 3 * 60 * 1000;
/** A boot record this close to a detected restart is the same restart. */
const MATCH_MS = 2 * 60 * 1000;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

/**
 * Builds the timeline for [from, to]. `points` are the node's uploads in that range (any order),
 * `boots` its recent boot records (used for uploads stored before boot IDs were kept), and
 * `online` whether the node is uploading right now.
 */
export function buildTimeline(input: { points: UptimePoint[]; boots: BootRecord[]; from: number; to: number; joinedAt: number; online: boolean }): Timeline {
  const points = [...input.points].sort((a, b) => a.ts - b.ts);
  const gaps: number[] = [];
  for (let i = 1; i < points.length; i += 1) gaps.push(points[i]!.ts - points[i - 1]!.ts);
  const intervalMs = median(gaps);
  // Three missed uploads in a row, and never less than the online window plus a margin.
  const gapMs = Math.max(MIN_GAP_MS, (intervalMs ?? 0) * 3);

  const runs: Run[] = [];
  const restarts: RestartEvent[] = [];
  const bootedAt = (point: UptimePoint) => (typeof point.uptimeMs === "number" ? point.ts - point.uptimeMs : null);

  for (let i = 0; i < points.length; i += 1) {
    const point = points[i]!;
    const previous = points[i - 1];
    const known = Boolean(point.bootId && previous?.bootId);
    const newBoot = known && point.bootId !== previous!.bootId;
    if (!previous || point.ts - previous.ts > gapMs) {
      if (newBoot) restarts.push({ at: bootedAt(point) ?? point.ts, reason: point.resetReason ?? null, afterStop: true });
      runs.push({
        start: point.ts,
        end: point.ts,
        uploads: 1,
        startKind: !previous ? "first" : !known ? "unknown" : newBoot ? "restart" : "reconnect",
        bootedAt: bootedAt(point),
        running: false,
        clipped: !previous && point.ts - input.from < gapMs && input.joinedAt < input.from,
        restarts: 0,
      });
      continue;
    }
    const run = runs.at(-1)!;
    run.end = point.ts;
    run.uploads += 1;
    if (newBoot) {
      run.restarts += 1;
      run.bootedAt = bootedAt(point);
      restarts.push({ at: bootedAt(point) ?? point.ts, reason: point.resetReason ?? null, afterStop: false });
    }
  }

  // Older uploads carry no boot ID: fall back to the node's boot records.
  for (const boot of input.boots) {
    if (boot.at < input.from || boot.at > input.to) continue;
    if (restarts.some((event) => Math.abs(event.at - boot.at) < MATCH_MS)) continue;
    const startsRun = runs.find((run, index) => index > 0 && run.startKind === "unknown" && boot.at >= runs[index - 1]!.end && boot.at <= run.start + MATCH_MS);
    if (startsRun) startsRun.startKind = "restart";
    const inside = runs.find((run) => boot.at > run.start + MATCH_MS && boot.at <= run.end);
    if (inside) inside.restarts += 1;
    restarts.push({ at: boot.at, reason: boot.reason, afterStop: Boolean(startsRun) });
  }
  restarts.sort((a, b) => a.at - b.at);

  const last = runs.at(-1);
  if (last && input.online) {
    last.running = true;
    last.end = input.to;
  }
  const onlineMs = runs.reduce((sum, run) => sum + (run.end - run.start), 0);
  const span = input.to - Math.max(input.from, input.joinedAt);
  return {
    from: input.from,
    to: input.to,
    gapMs,
    intervalMs,
    runs,
    restarts,
    onlineMs,
    uptime: span > 0 ? Math.min(1, onlineMs / span) : null,
    stops: runs.filter((run) => !run.running).length,
    longestMs: runs.reduce((max, run) => Math.max(max, run.end - run.start), 0),
  };
}

/** "2d 4h", "3h 12m", "4m 05s", "12s". */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h${d < 10 && m ? ` ${m}m` : ""}`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${s}s`;
}

/** Plain words for the firmware's reset reasons. */
export function resetReasonLabel(reason: string | null): string {
  switch (reason) {
    case "power_on": return "power switched on";
    case "brownout": return "power dipped (brownout)";
    case "panic": return "firmware crash";
    case "task_wdt":
    case "int_wdt":
    case "wdt": return "firmware froze (watchdog)";
    case "software": return "restarted by firmware (update or setup)";
    case "external": return "reset button";
    case "deep_sleep": return "woke from sleep";
    case null: return "reason not reported";
    default: return reason;
  }
}
