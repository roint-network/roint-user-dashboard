import assert from "node:assert/strict";
import test from "node:test";
import { isReplay, parseIngestBody } from "../app/lib/ingest.ts";

const valid = {
  node_id: "0123456789abcdef",
  boot_id: "fedcba9876543210",
  seq: 3,
  uptime_ms: 12000,
  firmware: "0.2.0-node",
  rssi: -51,
  readings: [{ sensor: "MQ-135", gpio: 34, adc_raw: 912, adc_pin_mv: 760 }],
};

test("accepts a well-formed upload", () => {
  const result = parseIngestBody(JSON.stringify(valid));
  assert.ok("body" in result);
  assert.equal(result.body.readings[0]?.adc_raw, 912);
});

test("rejects out-of-range and unknown values", () => {
  const cases = [
    { ...valid, node_id: "short" },
    { ...valid, seq: 0 },
    { ...valid, readings: [] },
    { ...valid, readings: [{ ...valid.readings[0], adc_raw: 5000 }] },
    { ...valid, readings: [{ ...valid.readings[0], sensor: "MQ-7" }] },
  ];
  for (const body of cases) assert.ok("error" in parseIngestBody(JSON.stringify(body)));
  assert.ok("error" in parseIngestBody("not json"));
  assert.ok("error" in parseIngestBody("x".repeat(5000)));
});

test("detects replays within the same boot only", () => {
  const last = { bootId: "aaaaaaaaaaaaaaaa", lastSeq: 10 };
  assert.equal(isReplay(last, "aaaaaaaaaaaaaaaa", 10), true);
  assert.equal(isReplay(last, "aaaaaaaaaaaaaaaa", 9), true);
  assert.equal(isReplay(last, "aaaaaaaaaaaaaaaa", 11), false);
  assert.equal(isReplay(last, "bbbbbbbbbbbbbbbb", 1), false);
  assert.equal(isReplay(null, "aaaaaaaaaaaaaaaa", 1), false);
});

test("accepts a valid reset reason and rejects junk", () => {
  const ok = parseIngestBody(JSON.stringify({ ...valid, reset_reason: "brownout" }));
  assert.ok("body" in ok && ok.body.reset_reason === "brownout");
  assert.ok("error" in parseIngestBody(JSON.stringify({ ...valid, reset_reason: "<script>" })));
});

test("measured_at: buffered uploads keep their time within the 24 h window", async () => {
  const { measuredTime, parseIngestBody } = await import("../app/lib/ingest.ts");
  const now = new Date("2026-10-31T12:00:00Z");
  assert.deepEqual(measuredTime(undefined, now), { at: now });
  assert.deepEqual(measuredTime(now.getTime() - 3600_000, now), { at: new Date(now.getTime() - 3600_000) });
  assert.ok("error" in measuredTime(now.getTime() - 25 * 3600_000, now));
  assert.ok("error" in measuredTime(now.getTime() + 5 * 60_000, now));
  assert.ok(!("error" in measuredTime(now.getTime() + 60_000, now)));
  const base = { node_id: "a".repeat(16), boot_id: "b".repeat(16), seq: 1, uptime_ms: 1, firmware: "0.3.0-node", readings: [{ sensor: "MQ-135", gpio: 34, adc_raw: 1, adc_pin_mv: 1 }] };
  assert.ok("body" in parseIngestBody(JSON.stringify({ ...base, measured_at: now.getTime() })));
  assert.ok("error" in parseIngestBody(JSON.stringify({ ...base, measured_at: 12.5 })));
  assert.ok("error" in parseIngestBody(JSON.stringify({ ...base, measured_at: 1000 })));
});
