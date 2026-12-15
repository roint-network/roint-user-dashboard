// Data-quality rules that decide whether an upload counts (and earns rewards).

export type QualityFlag = "ok" | "warming" | "saturated" | "dead" | "flatline" | "outdated";

/** MQ heaters need time before readings mean anything. */
export const WARMUP_MS = 60_000;
/** Identical readings this many uploads in a row look like a stuck or disconnected input. */
export const FLATLINE_RUN = 30;

export type ChannelHistory = { last?: number; run?: number };

/** Classifies one reading given the channel's previous value and how long it has been unchanged. */
export function classifyReading(
  adcRaw: number,
  uptimeMs: number,
  history: ChannelHistory,
  rules: { warmupMs: number; flatlineRun: number } = { warmupMs: WARMUP_MS, flatlineRun: FLATLINE_RUN },
): { flag: QualityFlag; run: number } {
  const run = history.last === adcRaw ? (history.run ?? 1) + 1 : 1;
  if (uptimeMs < rules.warmupMs) return { flag: "warming", run };
  if (adcRaw >= 4090) return { flag: "saturated", run };
  if (adcRaw <= 5) return { flag: "dead", run };
  if (run >= rules.flatlineRun) return { flag: "flatline", run };
  return { flag: "ok", run };
}

/** An upload is valid only if every reading in it is ok. */
export function isValidUpload(flags: QualityFlag[]): boolean {
  return flags.length > 0 && flags.every((flag) => flag === "ok");
}
