import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_PROTOCOL, evaluateSession, type SessionInput } from "../app/lib/sessions.ts";
import { dailyFactor, rawReading, sessionChannel } from "../scripts/simulator/signal.ts";

const protocol = { baseline_s: DEFAULT_PROTOCOL.baselineS, exposure_s: DEFAULT_PROTOCOL.exposureS, recovery_s: DEFAULT_PROTOCOL.recoveryS };
const total = protocol.baseline_s + protocol.exposure_s + protocol.recovery_s;

function session(kind: SessionInput["kind"], peak: number, calibration: SessionInput["calibration"]): SessionInput {
  const channel = sessionChannel(peak, protocol, 11);
  return { kind, firmware: "0.4.1-node", protocol: DEFAULT_PROTOCOL, intervalMs: 1000, uptimeAtStartMs: 600_000, uptimeAtEndMs: 600_000 + total * 1000, channels: [{ sensor: "MQ-3", ...channel }], calibration };
}

test("simulated recordings pass or fail the real gates as intended", () => {
  const blank = evaluateSession(session("blank", 0, null));
  assert.equal(blank.passed, true, JSON.stringify(blank.checks.filter((check) => !check.ok)));
  const blankPeak = blank.features[0]!.peak;
  const reference = evaluateSession(session("reference", 0.9, null));
  assert.equal(reference.passed, true, JSON.stringify(reference.checks.filter((check) => !check.ok)));
  const calibration = { blankPeak: { "MQ-3": blankPeak }, referencePeak: { "MQ-3": reference.features[0]!.peak } };
  // A strong sample passes against the node's own calibration; a careless one (sample kept away) is rejected.
  const strong = evaluateSession(session("sample", 0.8, calibration));
  assert.equal(strong.passed, true, JSON.stringify(strong.checks.filter((check) => !check.ok)));
  assert.equal(evaluateSession(session("sample", 0, calibration)).passed, false);
});

test("environment readings follow the daily rhythm, rise in episodes, and stay in range", () => {
  assert.ok(dailyFactor(8.5, 1) > dailyFactor(3, 1));
  const noise = () => 0.5;
  const quiet = rawReading({ ms: 0, base: 1000, sensor: "MQ-135", utcOffset: 0, traffic: 0, episodes: [], drift: 0, noise });
  const smoky = rawReading({ ms: 600_000, base: 1000, sensor: "MQ-135", utcOffset: 0, traffic: 0, episodes: [{ start: 0, end: 1_200_000, label: "Smoke", gain: { "MQ-135": 2.5 } }], drift: 0, noise });
  assert.ok(smoky / quiet > 1.3, "an episode crosses the network's 1.3× event threshold");
  assert.ok(rawReading({ ms: 600_000, base: 3900, sensor: "MQ-135", utcOffset: 0, traffic: 1, episodes: [{ start: 0, end: 1_200_000, label: "Smoke", gain: { "MQ-135": 3 } }], drift: 0, noise }) < 4090);
});
