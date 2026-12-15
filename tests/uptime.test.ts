import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTimeline, formatDuration, type UptimePoint } from "../app/lib/uptime.ts";

const S = 1000;
const MIN = 60 * S;
const T0 = Date.UTC(2026, 9, 30, 0, 0, 0);

/** Uploads every 10 s from `start` for `minutes`, on one boot whose uptime began at `bootAt`. */
function run(start: number, minutes: number, bootId: string, bootAt: number, reason: string | null = null): UptimePoint[] {
  const points: UptimePoint[] = [];
  for (let t = start; t < start + minutes * MIN; t += 10 * S) points.push({ ts: t, bootId, uptimeMs: t - bootAt, resetReason: reason });
  return points;
}

test("one continuous run while online lasts until now", () => {
  const points = run(T0, 60, "a", T0 - 30 * S);
  const timeline = buildTimeline({ points, boots: [], from: T0, to: T0 + 60 * MIN, joinedAt: T0, online: true });
  assert.equal(timeline.runs.length, 1);
  assert.equal(timeline.runs[0]!.running, true);
  assert.equal(timeline.runs[0]!.bootedAt, T0 - 30 * S);
  assert.equal(timeline.intervalMs, 10 * S);
  assert.equal(timeline.stops, 0);
  assert.ok(timeline.uptime! > 0.99);
});

test("a gap with a new boot ID is a restart, the same boot ID is a reconnect", () => {
  const points = [
    ...run(T0, 30, "a", T0),
    // Wi-Fi down for 20 min, the board kept running.
    ...run(T0 + 50 * MIN, 30, "a", T0),
    // Power cut for 10 min, the board booted again.
    ...run(T0 + 90 * MIN, 30, "b", T0 + 89 * MIN, "power_on"),
  ];
  const timeline = buildTimeline({ points, boots: [], from: T0, to: T0 + 121 * MIN, joinedAt: T0, online: false });
  assert.deepEqual(timeline.runs.map((r) => r.startKind), ["first", "reconnect", "restart"]);
  assert.equal(timeline.stops, 3);
  assert.equal(timeline.restarts.length, 1);
  assert.equal(timeline.restarts[0]!.at, T0 + 89 * MIN);
  assert.equal(timeline.restarts[0]!.reason, "power_on");
  assert.equal(timeline.restarts[0]!.afterStop, true);
});

test("a quick restart without a gap stays inside the run", () => {
  const points = [...run(T0, 10, "a", T0), ...run(T0 + 10 * MIN + 40 * S, 10, "b", T0 + 10 * MIN + 10 * S, "brownout")];
  const timeline = buildTimeline({ points, boots: [], from: T0, to: T0 + 30 * MIN, joinedAt: T0, online: false });
  assert.equal(timeline.runs.length, 1);
  assert.equal(timeline.runs[0]!.restarts, 1);
  assert.equal(timeline.restarts[0]!.afterStop, false);
  assert.equal(timeline.restarts[0]!.reason, "brownout");
});

test("uploads without boot IDs use the node's boot records", () => {
  const legacy = [...run(T0, 10, "x", T0), ...run(T0 + 30 * MIN, 10, "x", T0)].map(({ ts }) => ({ ts }));
  const timeline = buildTimeline({ points: legacy, boots: [{ at: T0 + 30 * MIN, reason: "panic" }], from: T0, to: T0 + 41 * MIN, joinedAt: T0, online: false });
  assert.deepEqual(timeline.runs.map((r) => r.startKind), ["first", "restart"]);
  assert.equal(timeline.restarts.length, 1);
});

test("a run that began before the range is marked clipped", () => {
  const timeline = buildTimeline({ points: run(T0, 10, "a", T0 - 5 * MIN), boots: [], from: T0, to: T0 + 10 * MIN, joinedAt: T0 - 60 * MIN, online: true });
  assert.equal(timeline.runs[0]!.clipped, true);
});

test("durations read like a person would say them", () => {
  assert.equal(formatDuration(12 * S), "12s");
  assert.equal(formatDuration(4 * MIN + 5 * S), "4m 05s");
  assert.equal(formatDuration(3 * 60 * MIN + 12 * MIN), "3h 12m");
  assert.equal(formatDuration(2 * 24 * 60 * MIN + 4 * 60 * MIN), "2d 4h");
});
