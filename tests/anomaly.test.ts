import assert from "node:assert/strict";
import { test } from "node:test";
import { currentAnomaly, episodes, scoreSeries, type Point } from "../app/lib/anomaly.ts";

const MIN = 60_000;

/** One reading a minute with ±1 % noise, a slow daily-like drift, and optional smell episodes. */
function series(minutes: number, smells: { from: number; to: number; gain: number }[] = [], seed = 7): Point[] {
  let state = seed;
  const noise = () => ((state = (state * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
  return Array.from({ length: minutes }, (_, minute) => {
    let value = 900 * (1 + 0.08 * Math.sin((minute / 1440) * 2 * Math.PI));
    for (const smell of smells) if (minute >= smell.from && minute < smell.to) value *= smell.gain;
    return { ts: minute * MIN, raw: Math.round(value * (1 + noise())), flag: "ok" };
  });
}

test("quiet air with noise and slow drift raises no alarm", () => {
  assert.equal(episodes(scoreSeries(series(1440))).length, 0);
});

test("a smell is detected once, from its start, and the baseline doesn't absorb it", () => {
  const found = episodes(scoreSeries(series(600, [{ from: 300, to: 345, gain: 1.6 }])));
  assert.equal(found.length, 1);
  assert.ok(found[0]!.start >= 300 * MIN && found[0]!.start <= 303 * MIN, "starts within 3 minutes");
  assert.ok(found[0]!.end >= 340 * MIN, "lasts as long as the smell (frozen baseline)");
  assert.ok(found[0]!.peakRatio > 1.4);
});

test("a single spike isn't an anomaly; flagged readings are ignored", () => {
  const spike = series(300);
  spike[200] = { ...spike[200]!, raw: spike[200]!.raw * 3 };
  assert.equal(episodes(scoreSeries(spike)).length, 0);
  const warming = series(300, [{ from: 200, to: 240, gain: 2 }]).map((point, index) => (index >= 200 && index < 240 ? { ...point, flag: "warming" } : point));
  assert.equal(episodes(scoreSeries(warming)).length, 0);
});

test("current state reports an open anomaly and since when", () => {
  const now = currentAnomaly(series(400, [{ from: 380, to: 400, gain: 1.8 }]));
  assert.ok(now?.anomalous);
  assert.ok(now!.since! >= 380 * MIN && now!.since! <= 383 * MIN);
  assert.equal(currentAnomaly(series(10)), null, "needs history first");
  assert.equal(currentAnomaly(series(400))?.anomalous, false);
});
