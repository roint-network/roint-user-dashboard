import assert from "node:assert/strict";
import { test } from "node:test";
import { modelPayload, parsePayload } from "../app/lib/chain-proof.ts";
import { canonical, fingerprint, MODEL_COMMITMENTS } from "../app/lib/model-registry.ts";

test("a model commitment round-trips through the on-chain payload", () => {
  const [model] = MODEL_COMMITMENTS;
  const text = modelPayload(model!.id, model!.version, model!.fingerprint);
  assert.match(text, /^ROINT-MODEL:v1:air-anomaly:\d+\.\d+\.\d+:[0-9a-f]{64}$/);
  const hex = `0x${Buffer.from(text).toString("hex")}`;
  assert.deepEqual(parsePayload(hex), { kind: "model", id: model!.id, version: model!.version, fingerprint: model!.fingerprint });
});

test("a fingerprint depends on the definition, not on key order", () => {
  assert.equal(canonical({ b: 1, a: [2, { d: 3, c: 4 }] }), '{"a":[2,{"c":4,"d":3}],"b":1}');
  assert.equal(fingerprint({ x: 1, y: 2 }), fingerprint({ y: 2, x: 1 }));
  assert.notEqual(fingerprint({ x: 1 }), fingerprint({ x: 2 }));
});
