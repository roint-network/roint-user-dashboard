import assert from "node:assert/strict";
import { test } from "node:test";
import { bucketUploads, mergeNewest } from "../app/lib/live.ts";

const reading = (adcRaw: number) => [{ sensor: "MQ-135", gpio: 34, adcRaw }];

test("bucketUploads keeps a fixed window ending at now, oldest first", () => {
  const now = Date.parse("2026-10-31T10:00:30Z");
  const buckets = bucketUploads(
    [
      { ts: "2026-10-31T10:00:25Z", valid: true, readings: reading(500) },
      { ts: "2026-10-31T10:00:21Z", valid: false, readings: reading(700) },
      { ts: "2026-10-31T09:59:59Z", valid: true, readings: reading(100) },
      { ts: "2026-10-31T09:00:00Z", valid: true, readings: reading(1) }, // outside the window
    ],
    now,
    20_000,
    3,
  );
  assert.equal(buckets.length, 3);
  assert.deepEqual(buckets.map((bucket) => bucket.t), ["2026-10-31T09:59:40.000Z", "2026-10-31T10:00:00.000Z", "2026-10-31T10:00:20.000Z"]);
  assert.deepEqual(buckets.map((bucket) => [bucket.valid, bucket.flagged]), [[1, 0], [0, 0], [1, 1]]);
  assert.deepEqual(buckets[2]!.sensors["MQ-135"], { sum: 1200, n: 2 });
  assert.deepEqual(buckets[1]!.sensors, {});
});

test("mergeNewest prepends new items newest first, skips duplicates, and caps", () => {
  const key = (item: { id: string }) => item.id;
  const list = [{ id: "b" }, { id: "a" }];
  assert.equal(mergeNewest(list, [{ id: "a" }], key, 10), list);
  assert.deepEqual(mergeNewest(list, [{ id: "c" }, { id: "d" }], key, 10).map(key), ["d", "c", "b", "a"]);
  assert.deepEqual(mergeNewest(list, [{ id: "c" }], key, 2).map(key), ["c", "b"]);
});
