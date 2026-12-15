// Validation for signed uploads sent by roint-node firmware to /api/ingest.

import { isHex } from "./node-crypto.ts";

export const SUPPORTED_SENSORS = ["MQ-3", "MQ-135"] as const;
export type SensorName = (typeof SUPPORTED_SENSORS)[number];

export type IngestReading = {
  sensor: SensorName;
  gpio: number;
  adc_raw: number;
  adc_pin_mv: number;
};

export type IngestBody = {
  node_id: string;
  boot_id: string;
  seq: number;
  uptime_ms: number;
  firmware: string;
  rssi?: number;
  /** Why the board last restarted (firmware 0.2.1+), e.g. "brownout" or "panic". */
  reset_reason?: string;
  /** When the readings were taken (Unix ms, from NTP; firmware 0.3+). Present on buffered uploads. */
  measured_at?: number;
  readings: IngestReading[];
};

export const MAX_INGEST_BYTES = 4096;

function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/** Returns the parsed body, or a human-readable reason it was rejected. */
export function parseIngestBody(raw: string): { body: IngestBody } | { error: string } {
  if (raw.length === 0 || raw.length > MAX_INGEST_BYTES) return { error: "Body is empty or too large." };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { error: "Body is not valid JSON." };
  }
  if (!value || typeof value !== "object") return { error: "Body must be a JSON object." };
  const data = value as Record<string, unknown>;

  if (!isHex(data.node_id, 16)) return { error: "node_id must be 16 hex characters." };
  if (!isHex(data.boot_id, 16)) return { error: "boot_id must be 16 hex characters." };
  if (!isInt(data.seq, 1, 2 ** 32 - 1)) return { error: "seq must be a positive integer." };
  if (!isInt(data.uptime_ms, 0, 2 ** 32 - 1)) return { error: "uptime_ms is invalid." };
  if (typeof data.firmware !== "string" || data.firmware.length > 32) return { error: "firmware is invalid." };
  if (data.rssi !== undefined && !isInt(data.rssi, -127, 0)) return { error: "rssi is invalid." };
  if (data.reset_reason !== undefined && (typeof data.reset_reason !== "string" || !/^[a-z_]{1,20}$/.test(data.reset_reason))) {
    return { error: "reset_reason is invalid." };
  }
  if (data.measured_at !== undefined && !(typeof data.measured_at === "number" && Number.isInteger(data.measured_at) && data.measured_at > 1_600_000_000_000 && data.measured_at < 4_000_000_000_000)) {
    return { error: "measured_at is invalid." };
  }
  if (!Array.isArray(data.readings) || data.readings.length === 0 || data.readings.length > 4) {
    return { error: "readings must contain 1 to 4 entries." };
  }

  const readings: IngestReading[] = [];
  for (const item of data.readings) {
    const reading = item as Record<string, unknown>;
    if (!SUPPORTED_SENSORS.includes(reading.sensor as SensorName)) return { error: "Unsupported sensor." };
    if (!isInt(reading.gpio, 0, 48)) return { error: "gpio is invalid." };
    if (!isInt(reading.adc_raw, 0, 4095)) return { error: "adc_raw must be 0-4095." };
    if (!isInt(reading.adc_pin_mv, 0, 3600)) return { error: "adc_pin_mv must be 0-3600." };
    readings.push({
      sensor: reading.sensor as SensorName,
      gpio: reading.gpio,
      adc_raw: reading.adc_raw,
      adc_pin_mv: reading.adc_pin_mv,
    });
  }

  return {
    body: {
      node_id: data.node_id,
      boot_id: data.boot_id,
      seq: data.seq,
      uptime_ms: data.uptime_ms,
      firmware: data.firmware,
      rssi: data.rssi as number | undefined,
      reset_reason: data.reset_reason as string | undefined,
      measured_at: data.measured_at as number | undefined,
      readings,
    },
  };
}

/** How far back a buffered (offline) upload may be dated, and how far ahead a clock may run. */
export const MAX_BACKFILL_MS = 24 * 3600 * 1000;
export const MAX_CLOCK_AHEAD_MS = 2 * 60 * 1000;

/**
 * When the readings were taken: the node's own clock when it sends one (offline buffer), else
 * arrival. Returns an error for times outside [now - 24 h, now + 2 min].
 */
export function measuredTime(measuredAt: number | undefined, now: Date): { at: Date } | { error: string } {
  if (measuredAt === undefined) return { at: now };
  if (measuredAt > now.getTime() + MAX_CLOCK_AHEAD_MS) return { error: "measured_at is in the future; check the node's clock." };
  if (measuredAt < now.getTime() - MAX_BACKFILL_MS) return { error: "measured_at is older than the 24-hour backfill window." };
  return { at: new Date(measuredAt) };
}

/** A repeated or older (boot, seq) pair is a replay and must be rejected. */
export function isReplay(
  last: { bootId?: string; lastSeq?: number } | null,
  bootId: string,
  seq: number,
): boolean {
  return last?.bootId === bootId && typeof last.lastSeq === "number" && seq <= last.lastSeq;
}
