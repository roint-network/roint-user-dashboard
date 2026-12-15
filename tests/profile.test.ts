import assert from "node:assert/strict";
import { test } from "node:test";
import { achievementsFor, streakDays } from "../app/lib/profile.ts";

test("streakDays counts consecutive days ending today or yesterday", () => {
  assert.equal(streakDays(["2026-10-29", "2026-10-30", "2026-10-31"], "2026-10-31"), 3);
  // No upload yet today: the streak from yesterday still stands.
  assert.equal(streakDays(["2026-10-29", "2026-10-30"], "2026-10-31"), 2);
  // A gap breaks it.
  assert.equal(streakDays(["2026-10-27", "2026-10-29", "2026-10-30"], "2026-10-31"), 2);
  assert.equal(streakDays(["2026-10-20"], "2026-10-31"), 0);
  assert.equal(streakDays([], "2026-10-31"), 0);
});

test("achievementsFor grants only what the activity proves, with capped progress", () => {
  const base = { nodes: 0, multiSensor: false, countries: 0, validUploads: 0, streak: 0, bestUptime: 0, labelled: 0, rank: null, tierIndex: 0 };
  assert.ok(achievementsFor(base).every((item) => !item.earned));
  const list = achievementsFor({ ...base, nodes: 1, validUploads: 1500, streak: 3, bestUptime: 0.96, rank: 4 });
  const byId = Object.fromEntries(list.map((item) => [item.id, item]));
  assert.equal(byId["first-node"]!.earned, true);
  assert.equal(byId["uploads-1k"]!.earned, true);
  assert.equal(byId["uploads-1k"]!.progress, 1000);
  assert.equal(byId["streak-7"]!.earned, false);
  assert.equal(byId["streak-7"]!.progress, 3);
  assert.equal(byId["uptime-95"]!.earned, true);
  assert.equal(byId["top-10"]!.earned, true);
  assert.equal(byId["fleet-3"]!.earned, false);
});
