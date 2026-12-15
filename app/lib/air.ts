// Relative air signal and smell-event detection.
//
// MQ sensors are uncalibrated, so we never claim ppm or an official AQI. Instead each
// channel is compared with its own recent baseline: a reading well above the node's
// normal level means "something is in the air" at that node.

export const BASELINE_ALPHA = 0.01; // slow exponential moving average (~100 uploads ≈ 17 min)
export const EVENT_START_RATIO = 1.3;
export const EVENT_END_RATIO = 1.12;

export type ChannelState = {
  baseline?: number;
  event?: OpenEvent | null;
};

export type OpenEvent = {
  startedAt: string;
  startValue: number;
  peakValue: number;
  peakRatio: number;
  samples: number;
  sumRatio: number;
};

export type ClosedEvent = OpenEvent & { endedAt: string; durationS: number };

/** 0–100, where 100 means "at this node's normal level" and lower means more gas than usual. */
export function airScore(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 1.05) return 100;
  return Math.max(0, Math.round(100 - (ratio - 1.05) * 125));
}

export function airLabel(score: number): "Normal" | "Slightly elevated" | "Elevated" | "High" {
  if (score >= 90) return "Normal";
  if (score >= 70) return "Slightly elevated";
  if (score >= 40) return "Elevated";
  return "High";
}

/**
 * Advances one channel by one reading: updates the baseline (only while no event is
 * open, so an event doesn't drag its own baseline up), opens/extends/closes events.
 */
export function stepChannel(
  state: ChannelState,
  value: number,
  at: Date,
): { state: ChannelState; ratio: number; closed: ClosedEvent | null } {
  const baseline = state.baseline ?? value;
  const ratio = baseline > 0 ? value / baseline : 1;
  let event = state.event ?? null;
  let closed: ClosedEvent | null = null;

  if (!event && ratio >= EVENT_START_RATIO) {
    event = { startedAt: at.toISOString(), startValue: Math.round(baseline), peakValue: value, peakRatio: ratio, samples: 1, sumRatio: ratio };
  } else if (event && ratio >= EVENT_END_RATIO) {
    event = {
      ...event,
      peakValue: Math.max(event.peakValue, value),
      peakRatio: Math.max(event.peakRatio, ratio),
      samples: event.samples + 1,
      sumRatio: event.sumRatio + ratio,
    };
  } else if (event) {
    const durationS = Math.max(1, Math.round((at.getTime() - new Date(event.startedAt).getTime()) / 1000));
    // A single spike is noise; only keep events seen in at least two uploads.
    if (event.samples >= 2) closed = { ...event, endedAt: at.toISOString(), durationS };
    event = null;
  }

  const nextBaseline = event ? baseline : baseline + BASELINE_ALPHA * (value - baseline);
  return { state: { baseline: nextBaseline, event }, ratio, closed };
}

/** Feature vector for the smell classifier. All features are scale-free so nodes are comparable. */
export function eventFeatures(event: ClosedEvent, secondRatio: number | null): number[] {
  return [
    Math.log(event.peakRatio),
    Math.log(event.sumRatio / event.samples),
    Math.log10(event.durationS),
    // How strongly the other sensor on the same node reacted (MQ-3 vs MQ-135), 0 when single-sensor.
    secondRatio === null ? 0 : Math.log(secondRatio),
  ];
}
