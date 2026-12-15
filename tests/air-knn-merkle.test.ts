import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { airLabel, airScore, eventFeatures, stepChannel, type ChannelState } from "../app/lib/air.ts";
import { leaveOneOutAccuracy, MIN_EXAMPLES, predict } from "../app/lib/knn.ts";
import { merkleProof, merkleRoot, verifyProof } from "../app/lib/merkle.ts";

test("air score is 100 at baseline and falls as gas rises", () => {
  assert.equal(airScore(1), 100);
  assert.ok(airScore(1.5) < airScore(1.2));
  assert.equal(airLabel(airScore(1)), "Normal");
  assert.equal(airLabel(airScore(2)), "High");
});

test("a sustained rise opens and closes an event; a single spike does not", () => {
  let state: ChannelState = {};
  const t = (s: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, s));
  for (let i = 0; i < 5; i += 1) state = stepChannel(state, 1000, t(i)).state;
  // single spike
  state = stepChannel(state, 1500, t(10)).state;
  const quiet = stepChannel(state, 1000, t(20));
  assert.equal(quiet.closed, null);
  state = quiet.state;
  // sustained rise
  state = stepChannel(state, 1500, t(30)).state;
  state = stepChannel(state, 1700, t(40)).state;
  const end = stepChannel(state, 1000, t(70));
  assert.ok(end.closed);
  assert.equal(end.closed?.samples, 2);
  assert.equal(end.closed?.durationS, 40);
  assert.equal(eventFeatures(end.closed!, null).length, 4);
});

test("kNN needs enough labels, then predicts the nearest class", () => {
  const few = [{ features: [0, 0, 0, 0], label: "Smoke" }];
  assert.equal(predict(few, [0, 0, 0, 0]), null);
  const examples = [
    ...Array.from({ length: 4 }, (_, i) => ({ features: [0.1 * i, 0, 1, 0], label: "Smoke" })),
    ...Array.from({ length: 4 }, (_, i) => ({ features: [2 + 0.1 * i, 2, 2, 0], label: "Alcohol / sanitizer" })),
  ];
  assert.ok(examples.length >= MIN_EXAMPLES);
  assert.equal(predict(examples, [2.1, 2, 2, 0])?.label, "Alcohol / sanitizer");
  assert.equal(leaveOneOutAccuracy(examples), 1);
});

test("merkle proofs verify every leaf and reject a wrong one", () => {
  const leaves = ["a", "b", "c", "d", "e"].map((x) => createHash("sha256").update(x).digest("hex"));
  const root = merkleRoot(leaves);
  leaves.forEach((leaf, i) => assert.equal(verifyProof(leaf, merkleProof(leaves, i), root), true));
  assert.equal(verifyProof(leaves[0]!, merkleProof(leaves, 1), root), false);
  assert.equal(merkleRoot([leaves[0]!]), leaves[0]);
});
