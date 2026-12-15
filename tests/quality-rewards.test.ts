import assert from "node:assert/strict";
import test from "node:test";
import { classifyReading, FLATLINE_RUN, isValidUpload, WARMUP_MS } from "../app/lib/quality.ts";
import { DAILY_CAP_PER_NODE, formatReward, REWARD_PER_VALID_UPLOAD, rewardFor, tierFor } from "../app/lib/rewards.ts";

test("readings are flagged for warm-up, saturation, dead input, and flatline", () => {
  assert.equal(classifyReading(900, WARMUP_MS - 1, {}).flag, "warming");
  assert.equal(classifyReading(4095, WARMUP_MS, {}).flag, "saturated");
  assert.equal(classifyReading(0, WARMUP_MS, {}).flag, "dead");
  assert.equal(classifyReading(900, WARMUP_MS, { last: 900, run: FLATLINE_RUN - 1 }).flag, "flatline");
  assert.deepEqual(classifyReading(901, WARMUP_MS, { last: 900, run: 20 }), { flag: "ok", run: 1 });
});

test("only all-ok uploads are valid", () => {
  assert.equal(isValidUpload(["ok", "ok"]), true);
  assert.equal(isValidUpload(["ok", "flatline"]), false);
  assert.equal(isValidUpload([]), false);
});

test("rewards stop at the daily cap and are zero for invalid uploads", () => {
  assert.equal(rewardFor(true, 0), REWARD_PER_VALID_UPLOAD);
  assert.equal(rewardFor(false, 0), 0);
  assert.equal(rewardFor(true, DAILY_CAP_PER_NODE - 1), 1);
  assert.equal(rewardFor(true, DAILY_CAP_PER_NODE), 0);
});

test("tiers and formatting", () => {
  assert.equal(tierFor(0).name, "Sniffer");
  assert.equal(tierFor(10_000_000).name, "Scout");
  assert.equal(tierFor(10_000 * 1_000_000).next, null);
  assert.equal(formatReward(10_000), "0.01");
  assert.equal(formatReward(12_340_000), "12.34");
});
