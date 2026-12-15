import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_PROTOCOL, evaluateSession, labelsFor, protocolPoints, rsOverRl, SUPPLY_MV, type Calibration, type SessionInput } from "../app/lib/sessions.ts";

const P = DEFAULT_PROTOCOL;
const N = protocolPoints(P);

/** Synthesizes pin millivolts for a sensor whose response R0/Rs − 1 follows `shape(t)`. */
function recording(peak: number, { noise = 0.002, drift = 0, seed = 1, tau = 8, decay = 25 } = {}) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  const r0 = 4; // Rs/RL in clean air
  const mv: number[] = [];
  for (let i = 0; i < N; i += 1) {
    const t = i - P.baselineS;
    let response = 0;
    if (t >= 0 && t < P.exposureS) response = peak * (1 - Math.exp(-t / tau));
    else if (t >= P.exposureS) response = peak * (1 - Math.exp(-P.exposureS / tau)) * Math.exp(-(t - P.exposureS) / decay);
    response += noise * rand() + (i < P.baselineS ? (drift * i) / P.baselineS : drift);
    const rs = r0 / (1 + response);
    const aout = SUPPLY_MV / (1 + rs);
    mv.push(Math.round(aout / 1.6));
  }
  return { mv, raw: mv.map((value) => Math.round((value / 3300) * 4095)) };
}

function input(overrides: Partial<SessionInput> = {}, peak = 0.6): SessionInput {
  const a = recording(peak), b = recording(peak / 4, { seed: 7 });
  return {
    kind: "sample",
    firmware: "0.4.1-node",
    protocol: P,
    intervalMs: 1000,
    uptimeAtStartMs: 600_000,
    uptimeAtEndMs: 600_000 + N * 1000,
    channels: [{ sensor: "MQ-3", ...a }, { sensor: "MQ-135", ...b }],
    calibration: { blankPeak: { "MQ-3": 0.01, "MQ-135": 0.01 }, referencePeak: { "MQ-3": 0.6, "MQ-135": 0.15 } },
    ...overrides,
  };
}

test("the resistance model inverts the divider", () => {
  const aout = SUPPLY_MV / (1 + 4);
  assert.ok(Math.abs(rsOverRl(aout / 1.6) - 4) < 1e-9);
});

test("a real ethanol-like response passes Gates 1–3 with sensible features", () => {
  const result = evaluateSession(input());
  assert.ok(result.passed, JSON.stringify(result.checks.filter((check) => !check.ok)));
  const mq3 = result.features.find((item) => item.sensor === "MQ-3")!;
  assert.ok(Math.abs(mq3.peak - 0.6) < 0.05, `peak ${mq3.peak}`);
  assert.ok(mq3.riseT90! > 10 && mq3.riseT90! < 30, `rise ${mq3.riseT90}`);
  assert.ok(mq3.recoveryT50! > 5 && mq3.recoveryT50! < 40, `recovery ${mq3.recoveryT50}`);
  assert.ok(Math.abs(result.normalized.find((item) => item.sensor === "MQ-3")!.relativePeak! - 1) < 0.1);
  assert.ok(result.crossRatio! > 3 && result.crossRatio! < 5);
});

test("clean air claimed as a sample is rejected; the same recording is a good blank", () => {
  const flat = { channels: [{ sensor: "MQ-3" as const, ...recording(0) }, { sensor: "MQ-135" as const, ...recording(0, { seed: 3 }) }] };
  const sample = evaluateSession(input(flat));
  assert.ok(!sample.passed && sample.checks.find((check) => check.id === "response")!.ok === false);
  const blank = evaluateSession(input({ ...flat, kind: "blank" }));
  assert.ok(blank.passed, JSON.stringify(blank.checks.filter((check) => !check.ok)));
  const dirtyBlank = evaluateSession(input({ kind: "blank" }));
  assert.ok(!dirtyBlank.passed && !dirtyBlank.checks.find((check) => check.id === "blank-clean")!.ok);
});

test("a sample no stronger than the node's own blank is rejected", () => {
  const calibration: Calibration = { blankPeak: { "MQ-3": 0.3, "MQ-135": 0.3 }, referencePeak: { "MQ-3": 0.6, "MQ-135": 0.15 } };
  const result = evaluateSession(input({ calibration }, 0.35));
  assert.ok(!result.checks.find((check) => check.id === "vs-blank")!.ok);
});

test("integrity: restart, cold heater, gaps, old firmware, saturation", () => {
  const ids = (result: ReturnType<typeof evaluateSession>) => result.checks.filter((check) => !check.ok).map((check) => check.id);
  assert.deepEqual(ids(evaluateSession(input({ uptimeAtEndMs: 1000 }))), ["continuous"]);
  assert.deepEqual(ids(evaluateSession(input({ uptimeAtStartMs: 30_000, uptimeAtEndMs: 30_000 + N * 1000 }))), ["warm"]);
  assert.deepEqual(ids(evaluateSession(input({ firmware: "0.3.0-node" }))), ["firmware"]);
  const short = input();
  short.channels = short.channels.map((channel) => ({ ...channel, raw: channel.raw.slice(0, 150), mv: channel.mv.slice(0, 150) }));
  assert.ok(ids(evaluateSession(short)).includes("coverage"));
  const saturated = input();
  saturated.channels[0]!.raw = saturated.channels[0]!.raw.map(() => 4095);
  assert.ok(ids(evaluateSession(saturated)).includes("range"));
});

test("an unsettled baseline fails Gate 2; an uncalibrated node fails Gate 3 only", () => {
  const drifting = input({ channels: [{ sensor: "MQ-3", ...recording(0.6, { drift: 0.08 }) }] });
  assert.ok(!evaluateSession(drifting).checks.find((check) => check.id === "baseline")!.ok);
  const result = evaluateSession(input({ calibration: null }));
  assert.deepEqual(result.checks.filter((check) => !check.ok).map((check) => check.id), ["calibrated"]);
});

test("labels on offer follow what the node's sensors can sense", () => {
  const mq135 = labelsFor(["MQ-135"]).map((label) => label.id);
  assert.ok(mq135.includes("incense") && !mq135.includes("fresh-milk") && !mq135.includes("water"));
  assert.equal(labelsFor(["MQ-3"]).find((label) => label.id === "vodka")!.best, "strong");
});

test("custom sample names are cleaned and validated", async () => {
  const { customLabel } = await import("../app/lib/sessions.ts");
  assert.deepEqual(customLabel("  Khukri   Rum "), { id: "custom:Khukri Rum", name: "Khukri Rum" });
  assert.equal(customLabel("Rakshi (40%)")?.name, "Rakshi (40%)");
  assert.equal(customLabel("x"), null);
  assert.equal(customLabel("<script>"), null);
  assert.equal(customLabel("a".repeat(41)), null);
});

test("restarts in the last 5 minutes block a session", async () => {
  const { recentRestarts } = await import("../app/lib/sessions.ts");
  const now = Date.UTC(2026, 9, 31, 12, 0, 0);
  const boots = [{ at: new Date(now - 10 * 60_000) }, { at: new Date(now - 4 * 60_000) }, { at: new Date(now - 30_000).toISOString() }];
  assert.equal(recentRestarts(boots, now), 2);
  assert.equal(recentRestarts([], now), 0);
});
