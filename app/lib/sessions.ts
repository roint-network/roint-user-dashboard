// Sample sessions: a guided, signed recording of one named sample, and Gates 1–3 that decide
// whether it is usable. Pure (no database), shared by the server, the app, and the tests.
//
// Protocol: clean-air BASELINE → EXPOSURE (sample held near the sensors) → RECOVERY, sampled
// once per second by the node and signed as one body. Phase 2 adds label evidence (Gate 4)
// and track record (Gate 5); here a sample that passes Gates 1–3 is "unverified", not "verified".

export type SensorName = "MQ-3" | "MQ-135";
export type SessionKind = "sample" | "blank" | "reference";
export type NodePurpose = "environment" | "samples" | "both";

export const NODE_PURPOSES: { id: NodePurpose; title: string; detail: string }[] = [
  { id: "environment", title: "Environment monitoring", detail: "Set up once and forget it: the node measures the air around it all day for the worldwide environment map and open data." },
  { id: "samples", title: "Sample collection", detail: "You record named samples (vodka, smoke, coffee…) in short guided sessions to build the open smell library." },
  { id: "both", title: "Both", detail: "Measures the air all day, and you can record samples whenever you like. Environment uploads pause during a session." },
];

export function canRecordSamples(purpose: NodePurpose | undefined): boolean {
  return purpose === "samples" || purpose === "both";
}

/** Phase lengths in seconds. Operators may shorten them only for tests (SAMPLE_PROTOCOL env). */
export type Protocol = { baselineS: number; exposureS: number; recoveryS: number; intervalMs: number };
export const DEFAULT_PROTOCOL: Protocol = { baselineS: 60, exposureS: 45, recoveryS: 120, intervalMs: 1000 };
/** The firmware keeps at most this many points per channel in RAM. */
export const MAX_POINTS = 300;
export const MIN_SESSION_FIRMWARE = "0.4.1-node";
/** MQ heaters need a few minutes before a response means anything. */
export const MIN_UPTIME_AT_START_MS = 180_000;

export function protocolPoints(protocol: Protocol): number {
  return Math.round(((protocol.baselineS + protocol.exposureS + protocol.recoveryS) * 1000) / protocol.intervalMs);
}

// ---------------------------------------------------------------- label catalog

export type Detectability = "strong" | "weak" | "none";
export type SampleLabel = { id: string; name: string; group: string; detect: Record<SensorName, Detectability>; note?: string };

/**
 * What MQ-3 (alcohol-type gases) and MQ-135 (ammonia, smoke, benzene-type gases) can plausibly
 * sense. Labels neither sensor can detect are listed but never offered, so nobody builds a
 * library of indistinguishable "fresh milk" recordings.
 */
export const SAMPLE_LABELS: SampleLabel[] = [
  { id: "vodka", name: "Vodka", group: "Alcohol", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "whisky", name: "Whisky", group: "Alcohol", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "beer", name: "Beer", group: "Alcohol", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "wine", name: "Wine", group: "Alcohol", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "hand-sanitizer", name: "Hand sanitizer", group: "Alcohol", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "rubbing-alcohol", name: "Rubbing alcohol (isopropyl)", group: "Alcohol", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "perfume", name: "Perfume / deodorant", group: "Personal care", detect: { "MQ-3": "strong", "MQ-135": "weak" } },
  { id: "acetone", name: "Nail polish remover (acetone)", group: "Household", detect: { "MQ-3": "weak", "MQ-135": "weak" } },
  { id: "ammonia-cleaner", name: "Ammonia cleaner", group: "Household", detect: { "MQ-3": "weak", "MQ-135": "strong" } },
  { id: "vinegar", name: "Vinegar", group: "Household", detect: { "MQ-3": "weak", "MQ-135": "weak" } },
  { id: "petrol", name: "Petrol / gasoline", group: "Fuel", detect: { "MQ-3": "strong", "MQ-135": "strong" } },
  { id: "incense", name: "Incense smoke", group: "Smoke", detect: { "MQ-3": "weak", "MQ-135": "strong" } },
  { id: "candle-smoke", name: "Candle smoke (just blown out)", group: "Smoke", detect: { "MQ-3": "weak", "MQ-135": "strong" } },
  { id: "coffee", name: "Ground coffee", group: "Food", detect: { "MQ-3": "weak", "MQ-135": "weak" } },
  { id: "onion", name: "Cut onion", group: "Food", detect: { "MQ-3": "weak", "MQ-135": "weak" } },
  { id: "spoiled-milk", name: "Spoiled milk", group: "Food", detect: { "MQ-3": "weak", "MQ-135": "weak" } },
  { id: "fresh-milk", name: "Fresh milk", group: "Food", detect: { "MQ-3": "none", "MQ-135": "none" }, note: "Gives off too little gas for MQ sensors; needs a BME688-class sensor (hardware tier 2)." },
  { id: "water", name: "Plain water", group: "Food", detect: { "MQ-3": "none", "MQ-135": "none" }, note: "Use it as your blank reference instead." },
];

/** Labels a node can record: at least one of its sensors can sense them. */
export function labelsFor(sensors: SensorName[]): (SampleLabel & { best: Detectability })[] {
  return SAMPLE_LABELS.map((label) => {
    const levels = sensors.map((sensor) => label.detect[sensor] ?? "none");
    const best: Detectability = levels.includes("strong") ? "strong" : levels.includes("weak") ? "weak" : "none";
    return { ...label, best };
  }).filter((label) => label.best !== "none");
}

// ---------------------------------------------------------------- signal model

/**
 * MQ module: AOUT = Vc·RL/(RL+Rs), read through the 12 kΩ / 20 kΩ divider (pin = AOUT·20/32).
 * Rs/RL = (Vc − AOUT)/AOUT. Dividing by the baseline's Rs/RL cancels the unknown load
 * resistor, which is what makes boards built by different people comparable.
 */
export const SUPPLY_MV = 5000;
const DIVIDER = 32 / 20;

export function rsOverRl(pinMv: number): number {
  const aout = Math.min(SUPPLY_MV - 1, Math.max(1, pinMv * DIVIDER));
  return (SUPPLY_MV - aout) / aout;
}

/** Gas response: R0/Rs − 1 (0 in clean air, grows as MOS resistance drops). */
export function responseSeries(pinMv: number[], baselineEnd: number, window = 30): { response: number[]; r0: number } {
  const start = Math.max(0, baselineEnd - window);
  const base = pinMv.slice(start, baselineEnd).map(rsOverRl);
  const r0 = base.reduce((sum, value) => sum + value, 0) / Math.max(1, base.length);
  return { response: pinMv.map((mv) => r0 / rsOverRl(mv) - 1), r0 };
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const std = (values: number[]) => {
  const m = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - m) ** 2)));
};

export type ChannelFeatures = {
  sensor: SensorName;
  /** Peak of R0/Rs − 1 during exposure and the following 15 s. */
  peak: number;
  /** Seconds from exposure start to 90% of the peak. */
  riseT90: number | null;
  /** Seconds from exposure end until the response falls below half the peak (null: it didn't). */
  recoveryT50: number | null;
  /** Response integrated over exposure and recovery (response·seconds). */
  area: number;
  /** Mean slope over the first 10 s of exposure (response per second). */
  initialSlope: number;
  /** Baseline noise (std of the response during the baseline window). */
  noise: number;
  /** Relative drift across the baseline window. */
  drift: number;
  snr: number;
  /** Fraction of the peak still present at the end of recovery. */
  residual: number;
};

export function channelFeatures(sensor: SensorName, pinMv: number[], protocol: Protocol): ChannelFeatures {
  const perS = 1000 / protocol.intervalMs;
  const baselineEnd = Math.round(protocol.baselineS * perS);
  const exposureEnd = Math.round((protocol.baselineS + protocol.exposureS) * perS);
  const { response } = responseSeries(pinMv, baselineEnd);
  const baseWindow = response.slice(Math.max(0, baselineEnd - 30 * perS), baselineEnd);
  const noise = std(baseWindow);
  const head = mean(baseWindow.slice(0, Math.max(1, Math.round(5 * perS))));
  const tail = mean(baseWindow.slice(-Math.max(1, Math.round(5 * perS))));
  const drift = Math.abs(tail - head);
  const searchEnd = Math.min(response.length, exposureEnd + Math.round(15 * perS));
  let peak = -Infinity;
  let peakAt = baselineEnd;
  for (let i = baselineEnd; i < searchEnd; i += 1) {
    if (response[i]! > peak) {
      peak = response[i]!;
      peakAt = i;
    }
  }
  if (!Number.isFinite(peak)) peak = 0;
  let riseT90: number | null = null;
  for (let i = baselineEnd; i <= peakAt; i += 1) {
    if (response[i]! >= 0.9 * peak) {
      riseT90 = (i - baselineEnd) / perS;
      break;
    }
  }
  let recoveryT50: number | null = null;
  for (let i = Math.max(exposureEnd, peakAt); i < response.length; i += 1) {
    if (response[i]! <= 0.5 * peak) {
      recoveryT50 = (i - exposureEnd) / perS;
      break;
    }
  }
  const area = response.slice(baselineEnd).reduce((sum, value) => sum + Math.max(0, value), 0) / perS;
  const slopeEnd = Math.min(response.length - 1, baselineEnd + Math.round(10 * perS));
  const initialSlope = (response[slopeEnd]! - response[baselineEnd]!) / ((slopeEnd - baselineEnd) / perS || 1);
  const end = mean(response.slice(-Math.max(1, Math.round(5 * perS))));
  const round = (value: number, digits = 4) => Math.round(value * 10 ** digits) / 10 ** digits;
  return {
    sensor,
    peak: round(peak),
    riseT90,
    recoveryT50,
    area: round(area, 2),
    initialSlope: round(initialSlope, 5),
    noise: round(noise, 5),
    drift: round(drift, 5),
    snr: round(peak / Math.max(noise, 0.005), 2),
    residual: peak > 0 ? round(Math.max(0, end) / peak, 3) : 0,
  };
}

// ---------------------------------------------------------------- gates

export type Check = { id: string; gate: 1 | 2 | 3; ok: boolean; detail: string };
export type Calibration = { blankPeak: Partial<Record<SensorName, number>>; referencePeak: Partial<Record<SensorName, number>> };

export type SessionInput = {
  kind: SessionKind;
  firmware: string;
  protocol: Protocol;
  intervalMs: number;
  uptimeAtStartMs: number;
  uptimeAtEndMs: number;
  channels: { sensor: SensorName; raw: number[]; mv: number[] }[];
  calibration: Calibration | null;
};

export type SessionResult = {
  passed: boolean;
  checks: Check[];
  features: ChannelFeatures[];
  /** Gate 3: peaks relative to this node's own ethanol reference (comparable across boards). */
  normalized: { sensor: SensorName; relativePeak: number | null }[];
  /** MQ-3 peak / MQ-135 peak, when the node has both: a selectivity fingerprint. */
  crossRatio: number | null;
};

function compareVersion(a: string, b: string) {
  const parts = (version: string) => (version.match(/^(\d+)\.(\d+)\.(\d+)/)?.slice(1) ?? ["0", "0", "0"]).map(Number);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i]! - y[i]!;
  return 0;
}

/** Response thresholds (Phase 1; tuned with real data in Phase 2). */
export const THRESHOLDS = { minSnr: 5, minPeak: 0.05, blankMaxPeak: 0.03, maxDrift: 0.03, maxResidual: 0.5, minCoverage: 0.95, blankMultiple: 3 };

/** Runs Gates 1–3 on a finished recording. */
export function evaluateSession(input: SessionInput): SessionResult {
  const checks: Check[] = [];
  const add = (gate: 1 | 2 | 3, id: string, ok: boolean, detail: string) => checks.push({ id, gate, ok, detail });
  const { protocol } = input;
  const expected = protocolPoints(protocol);
  const expectedMs = (protocol.baselineS + protocol.exposureS + protocol.recoveryS) * 1000;

  // Gate 1 · integrity
  add(1, "firmware", compareVersion(input.firmware, MIN_SESSION_FIRMWARE) >= 0, `Firmware ${input.firmware} (needs ${MIN_SESSION_FIRMWARE} or newer).`);
  add(1, "warm", input.uptimeAtStartMs >= MIN_UPTIME_AT_START_MS, `Heater warm for ${Math.round(input.uptimeAtStartMs / 1000)} s before the session (needs ${MIN_UPTIME_AT_START_MS / 1000} s).`);
  const elapsed = input.uptimeAtEndMs - input.uptimeAtStartMs;
  add(1, "continuous", elapsed > 0 && Math.abs(elapsed - expectedMs) <= expectedMs * 0.1, elapsed > 0 ? `Recorded continuously for ${Math.round(elapsed / 1000)} s (expected ${expectedMs / 1000} s).` : "The node restarted during the session.");
  add(1, "interval", Math.abs(input.intervalMs - protocol.intervalMs) <= 100, `Sampled every ${input.intervalMs} ms.`);
  const coverage = Math.min(...input.channels.map((channel) => Math.min(channel.raw.length, channel.mv.length) / expected));
  add(1, "coverage", input.channels.length > 0 && coverage >= THRESHOLDS.minCoverage, `${Math.round(coverage * 100)}% of the expected readings present.`);
  const bad = input.channels.flatMap((channel) => channel.raw).filter((value) => value >= 4090 || value <= 5).length;
  const total = input.channels.reduce((sum, channel) => sum + channel.raw.length, 0);
  add(1, "range", total > 0 && bad / total <= 0.02, bad ? `${bad} readings maxed out or at zero.` : "No maxed-out or zero readings.");

  const features = input.channels.map((channel) => channelFeatures(channel.sensor, channel.mv, protocol));
  const strongest = features.reduce<ChannelFeatures | null>((best, item) => (!best || item.peak > best.peak ? item : best), null);

  // Gate 2 · physics
  const stable = features.every((item) => item.drift <= THRESHOLDS.maxDrift);
  add(2, "baseline", stable, stable ? "Clean-air baseline was stable." : "The baseline drifted: the sensor or the air wasn't settled. Let the node warm up longer and keep the area still.");
  if (input.kind === "blank") {
    const clean = features.every((item) => item.peak < THRESHOLDS.blankMaxPeak || item.snr < 3);
    add(2, "blank-clean", clean, clean ? "The blank showed no response, as it should." : "The blank responded: the container or the air around it isn't clean. Rinse the jar, move away from smells, and record the blank again.");
  } else {
    const responded = Boolean(strongest && strongest.snr >= THRESHOLDS.minSnr && strongest.peak >= THRESHOLDS.minPeak);
    add(2, "response", responded, strongest ? `Strongest response ${(strongest.peak * 100).toFixed(1)}% on ${strongest.sensor} (${strongest.snr}× the noise; needs ${THRESHOLDS.minSnr}× and ${THRESHOLDS.minPeak * 100}%).` : "No channels recorded.");
    const shaped = Boolean(strongest && strongest.riseT90 !== null);
    add(2, "shape", shaped, shaped ? `Rose during exposure (90% after ${strongest!.riseT90} s).` : "The response didn't rise while the sample was held near the sensors.");
    const recovered = Boolean(strongest && strongest.residual <= THRESHOLDS.maxResidual);
    add(2, "recovery", recovered, strongest ? `Returned toward clean air (${Math.round(strongest.residual * 100)}% of the peak left at the end).` : "No recovery measured.");
    const blank = input.calibration?.blankPeak;
    if (blank && strongest) {
      const blankPeak = blank[strongest.sensor] ?? 0;
      const different = strongest.peak >= Math.max(blankPeak * THRESHOLDS.blankMultiple, blankPeak + 0.03);
      add(2, "vs-blank", different, different ? `Clearly above your blank (${(blankPeak * 100).toFixed(1)}%).` : `No different from your blank (${(blankPeak * 100).toFixed(1)}%): this recording looks like clean air.`);
    }
  }

  // Gate 3 · normalization (always computed; required for samples)
  const reference = input.calibration?.referencePeak;
  const normalized = features.map((item) => ({
    sensor: item.sensor,
    relativePeak: reference?.[item.sensor] ? Math.round((item.peak / reference[item.sensor]!) * 1000) / 1000 : null,
  }));
  const mq3 = features.find((item) => item.sensor === "MQ-3");
  const mq135 = features.find((item) => item.sensor === "MQ-135");
  const crossRatio = mq3 && mq135 && mq135.peak > 0.005 ? Math.round((mq3.peak / mq135.peak) * 1000) / 1000 : null;
  if (input.kind === "sample") {
    const calibrated = Boolean(input.calibration && Object.keys(input.calibration.blankPeak).length && Object.keys(input.calibration.referencePeak).length);
    add(3, "calibrated", calibrated, calibrated ? "Normalized against your node's blank and ethanol reference." : "Record a blank and an ethanol reference first, so this sample can be compared with other boards.");
  }

  return { passed: checks.every((check) => check.ok), checks, features, normalized, crossRatio };
}

/** The text the owner's wallet signs to start a session. */
/** A sample name the owner typed. The label id keeps the name, so the wallet signs exactly it. */
export const CUSTOM_PREFIX = "custom:";
export function customLabel(name: string): { id: string; name: string } | null {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,'&()%/-]{1,39}$/u.test(clean)) return null;
  return { id: `${CUSTOM_PREFIX}${clean}`, name: clean };
}

/** A session takes ~4 minutes of steady running; a node that keeps rebooting can't record one. */
export const STABLE_WINDOW_MS = 5 * 60 * 1000;
export function recentRestarts(boots: { at: Date | string }[], now: number): number {
  return boots.filter((boot) => now - new Date(boot.at).getTime() < STABLE_WINDOW_MS).length;
}

export function cancelMessage(sessionId: string, issuedAt: string): string {
  return `ROInt.network cancel sample session\nSession: ${sessionId}\nIssued: ${issuedAt}`;
}

export function sessionMessage(nodeId: string, kind: SessionKind, label: string, issuedAt: string): string {
  return `ROInt.network sample session\nNode: ${nodeId}\nKind: ${kind}\nLabel: ${label}\nIssued: ${issuedAt}`;
}

/** The text the owner's wallet signs to change a node's purpose. */
export function purposeMessage(nodeId: string, purpose: NodePurpose, issuedAt: string): string {
  return `ROInt.network node purpose\nNode: ${nodeId}\nPurpose: ${purpose}\nIssued: ${issuedAt}`;
}
