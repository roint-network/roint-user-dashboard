// MQ sensor signal model. Raw ADC readings (0–4095 through the 12 kΩ / 20 kΩ divider) for a
// board with its own clean-air level and sensitivity, following the city's daily rhythm, with
// slow drift, noise, and smell episodes. Sample sessions use the same MOS physics as the
// session tests: response R0/Rs − 1 rising during exposure and decaying in recovery.

export type Sensor = "MQ-135" | "MQ-3";
export type Episode = { start: number; end: number; label: string; gain: Partial<Record<Sensor, number>> };

/** Deterministic pseudo-random numbers, so a node's history is reproducible from its seed. */
export function rng(seed: number) {
  let state = seed % 2147483647 || 1;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

export function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)]!;
}

export function between(random: () => number, [low, high]: readonly [number, number] | readonly number[]): number {
  return low! + random() * (high! - low!);
}

/** Hour of day (0–24) in the node's city. */
export function localHour(ms: number, utcOffset: number): number {
  return ((((ms / 3_600_000 + utcOffset) % 24) + 24) % 24);
}

/** Traffic-shaped daily factor: morning and evening rush, quiet nights. */
export function dailyFactor(hour: number, traffic: number): number {
  const rush = Math.exp(-((hour - 8.5) ** 2) / 3) + Math.exp(-((hour - 18.5) ** 2) / 4);
  const night = hour < 5 ? -0.06 : 0;
  return 1 + traffic * (0.12 * rush) + night;
}

/**
 * One raw reading. `base` is the board's clean-air level for this sensor; `seedTime` decorrelates
 * noise between channels. Never flat (the network flags 30 identical readings) and never
 * saturated (clamped below 4090).
 */
export function rawReading(opts: { ms: number; base: number; sensor: Sensor; utcOffset: number; traffic: number; episodes: Episode[]; drift: number; noise: () => number }): number {
  const hour = localHour(opts.ms, opts.utcOffset);
  let value = opts.base * dailyFactor(hour, opts.sensor === "MQ-135" ? opts.traffic : opts.traffic * 0.3);
  value *= 1 + opts.drift;
  for (const episode of opts.episodes) {
    if (opts.ms < episode.start || opts.ms > episode.end) continue;
    const gain = episode.gain[opts.sensor] ?? 1;
    // Rise over the first quarter, plateau, then fall: like a real smell passing.
    const span = episode.end - episode.start;
    const t = (opts.ms - episode.start) / span;
    const envelope = t < 0.25 ? t / 0.25 : t > 0.75 ? (1 - t) / 0.25 : 1;
    value *= 1 + (gain - 1) * envelope;
  }
  value *= 1 + (opts.noise() - 0.5) * 0.03;
  return Math.max(20, Math.min(4080, Math.round(value)));
}

/** ESP32 pin millivolts for a raw reading (analogReadMilliVolts is close to linear here). */
export function pinMv(raw: number): number {
  return Math.round((raw / 4095) * 3150 + 40);
}

/**
 * A sample session recording for one channel, in pin mV and raw, at 1 point per second.
 * `peak` is the response R0/Rs − 1 at the end of exposure (0 for a blank).
 */
export function sessionChannel(peak: number, protocol: { baseline_s: number; exposure_s: number; recovery_s: number }, seed: number, r0 = 4) {
  const random = rng(seed);
  const points = protocol.baseline_s + protocol.exposure_s + protocol.recovery_s;
  const tau = 5 + random() * 6;
  const decay = 8 + random() * 14;
  const mv: number[] = [];
  for (let i = 0; i < points; i += 1) {
    const t = i - protocol.baseline_s;
    let response = t < 0 ? 0 : t < protocol.exposure_s ? peak * (1 - Math.exp(-t / tau)) : peak * (1 - Math.exp(-protocol.exposure_s / tau)) * Math.exp(-(t - protocol.exposure_s) / decay);
    response += 0.002 * (random() - 0.5) * 2;
    const rs = r0 / (1 + response);
    mv.push(Math.round(5000 / (1 + rs) / 1.6));
  }
  return { mv, raw: mv.map((value) => Math.round(((value - 40) / 3150) * 4095)) };
}
