import assert from "node:assert/strict";
import test from "node:test";
import { bannerMotif, wrapTitle } from "../app/lib/banner.ts";

test("titles wrap into balanced lines of at most 30 characters", () => {
  const lines = wrapTitle("Build a ROInt Node with an ESP32 and an MQ-135 in 15 minutes");
  assert.equal(lines.length, 3);
  assert.ok(lines.every((line) => line.length <= 30));
  assert.ok(lines.at(-1)!.split(" ").length > 1, "no lone last word");
  assert.deepEqual(wrapTitle("Short title"), ["Short title"]);
});

test("titles too long for three lines end with an ellipsis", () => {
  const lines = wrapTitle("A very long title that keeps going and going well beyond what three lines of a banner can hold");
  assert.equal(lines.length, 3);
  assert.ok(lines[2]!.endsWith("…"));
});

test("the illustration follows tags first, then the section", () => {
  assert.equal(bannerMotif({ slug: "set-up-metamask", category: "guides", tags: ["wallet"] }), "wallet");
  assert.equal(bannerMotif({ slug: "x", category: "guides", tags: ["testnet"] }), "chain");
  assert.equal(bannerMotif({ slug: "x", category: "engineering", tags: ["api", "openapi"] }), "api");
  assert.equal(bannerMotif({ slug: "x", category: "research", tags: ["ai", "api"] }), "ai");
  assert.equal(bannerMotif({ slug: "x", category: "news", tags: ["announcement", "peaq"] }), "news");
  assert.equal(bannerMotif({ slug: "x", category: "product", tags: [] }), "product");
  assert.equal(bannerMotif({ slug: "x", category: "unknown", tags: [] }), "news");
});
