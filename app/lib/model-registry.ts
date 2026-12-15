// AI module versions with a fixed definition, committed on-chain by fingerprint. Kept free of
// server-only imports so the anchoring job can use it without loading the models themselves.

import { createHash } from "node:crypto";
import airAnomalyCard from "./model-cards/air-anomaly.json" with { type: "json" };
import { ANOMALY_PARAMS } from "./anomaly.ts";

/** Stable JSON (sorted keys) so a fingerprint doesn't depend on key order. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`).join(",")}}`;
  return JSON.stringify(value);
}

export function fingerprint(definition: unknown): string {
  return createHash("sha256").update(canonical(definition)).digest("hex");
}

export const AIR_ANOMALY_METHOD = "Per node and sensor: rolling median and MAD of log(raw) over the trailing window (per-minute means of ok readings); robust z = (x − median)/(1.4826·MAD), spread floored at minSpread; anomaly when z ≥ enter for minRun readings, until z < exit; baseline frozen while open.";
export const AIR_ANOMALY = { id: "air-anomaly", version: airAnomalyCard.version, method: AIR_ANOMALY_METHOD, params: ANOMALY_PARAMS };

/** Every module version to commit: id, version, and the SHA-256 of its definition. */
export const MODEL_COMMITMENTS = [{ id: AIR_ANOMALY.id, version: AIR_ANOMALY.version, fingerprint: fingerprint(AIR_ANOMALY) }];
