// Air-anomaly detection (AI module "air-anomaly"): unsupervised, per node and sensor. Each board
// is compared with its own recent air, not with other boards (MQ sensors differ a lot between
// units). Pure, so the server, the benchmark, and the tests run the same code.
//
// Method: on log(raw), a rolling median over the trailing window is the board's "normal"; the
// spread is the median absolute deviation (MAD). A robust z-score = (x − median) / (1.4826·MAD),
// with a floor so a very quiet sensor isn't flagged for tiny wiggles. An anomaly starts when z
// stays ≥ `enter` for `minRun` consecutive readings and ends when it falls below `exit`. While an
// anomaly is open, the baseline is frozen at its start, so a long smell can't become "normal".

export type AnomalyParams = {
  /** Trailing window for the baseline, in minutes. */
  windowMinutes: number;
  /** Readings needed in the window before scoring. */
  minPoints: number;
  enter: number;
  exit: number;
  minRun: number;
  /** Minimum spread in log units (≈ 1.5 %), so sensor noise alone never triggers. */
  minSpread: number;
};

export const ANOMALY_PARAMS: AnomalyParams = { windowMinutes: 120, minPoints: 20, enter: 4, exit: 2, minRun: 3, minSpread: 0.015 };

export type Point = { ts: number; raw: number; flag?: string | null };
export type Scored = { ts: number; raw: number; baseline: number; z: number; anomalous: boolean };
export type Episode = { start: number; end: number; peakZ: number; peakRatio: number };

function median(sorted: number[]): number {
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** Scores a series (any order; non-ok readings are ignored) and marks anomalous readings. */
export function scoreSeries(points: Point[], params: AnomalyParams = ANOMALY_PARAMS): Scored[] {
  const usable = points.filter((point) => point.raw > 0 && (point.flag == null || point.flag === "ok")).sort((a, b) => a.ts - b.ts);
  const windowMs = params.windowMinutes * 60_000;
  const out: Scored[] = [];
  let start = 0;
  let run = 0;
  let inside = false;
  // Baseline statistics from before the current run started; frozen while a run or anomaly is open.
  let frozen: { center: number; spread: number } | null = null;
  for (let i = 0; i < usable.length; i += 1) {
    const point = usable[i]!;
    while (usable[start]!.ts < point.ts - windowMs) start += 1;
    // Baseline from the window before this reading (the reading itself mustn't vote).
    const history = usable.slice(start, i).map((item) => Math.log(item.raw));
    if (history.length < params.minPoints) {
      out.push({ ts: point.ts, raw: point.raw, baseline: point.raw, z: 0, anomalous: false });
      continue;
    }
    let stats: { center: number; spread: number } | null = frozen;
    if (!stats) {
      const sorted = [...history].sort((a, b) => a - b);
      const center = median(sorted);
      stats = { center, spread: Math.max(params.minSpread, 1.4826 * median(sorted.map((value) => Math.abs(value - center)).sort((a, b) => a - b))) };
    }
    const z = (Math.log(point.raw) - stats.center) / stats.spread;
    if (!inside) {
      if (z >= params.enter) {
        if (run === 0) frozen = stats;
        run += 1;
      } else {
        run = 0;
        frozen = null;
      }
      if (run >= params.minRun) {
        inside = true;
        // The readings that built up the run belong to the anomaly too.
        for (let back = 1; back < params.minRun; back += 1) out[out.length - back]!.anomalous = true;
      }
    } else if (z < params.exit) {
      inside = false;
      run = 0;
      frozen = null;
    }
    out.push({ ts: point.ts, raw: point.raw, baseline: Math.exp(stats.center), z, anomalous: inside });
  }
  return out;
}

/** Consecutive anomalous readings as episodes. */
export function episodes(scored: Scored[]): Episode[] {
  const out: Episode[] = [];
  let current: Episode | null = null;
  for (const point of scored) {
    if (point.anomalous) {
      const ratio = point.raw / point.baseline;
      if (!current) current = { start: point.ts, end: point.ts, peakZ: point.z, peakRatio: ratio };
      current.end = point.ts;
      current.peakZ = Math.max(current.peakZ, point.z);
      current.peakRatio = Math.max(current.peakRatio, ratio);
    } else if (current) {
      out.push(current);
      current = null;
    }
  }
  if (current) out.push(current);
  return out;
}

export type AnomalyNow = { anomalous: boolean; z: number; value: number; baseline: number; ratio: number; since: number | null; at: number } | null;

/** The state at the latest reading: anomalous or not, how far from normal, and since when. Null without enough history. */
export function currentAnomaly(points: Point[], params: AnomalyParams = ANOMALY_PARAMS): AnomalyNow {
  const scored = scoreSeries(points, params);
  const last = scored.at(-1);
  if (!last || scored.length <= params.minPoints) return null;
  let since: number | null = null;
  if (last.anomalous) {
    for (let i = scored.length - 1; i >= 0 && scored[i]!.anomalous; i -= 1) since = scored[i]!.ts;
  }
  return { anomalous: last.anomalous, z: last.z, value: last.raw, baseline: last.baseline, ratio: last.raw / last.baseline, since, at: last.ts };
}
