import assert from "node:assert/strict";
import { test } from "node:test";
import { anchorPayload, completedDays, datasetLine, datasetPayload, parsePayload } from "../app/lib/chain-proof.ts";

const ROOT = "c5e431ed9c6ae453f68a2fa922c61635be8d1ed82db3aa9db8068f8e398f6a6c";

test("payloads round-trip through transaction data (hex) and text", () => {
  const hex = `0x${Buffer.from(anchorPayload(ROOT)).toString("hex")}`;
  assert.deepEqual(parsePayload(hex), { kind: "anchor", root: ROOT });
  assert.deepEqual(parsePayload(datasetPayload("2026-10-30", ROOT)), { kind: "dataset", day: "2026-10-30", sha256: ROOT, cid: null });
  const cid = "bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku";
  assert.equal(datasetPayload("2026-10-30", ROOT, cid), `ROINT-DATASET:v2:2026-10-30:${ROOT}:${cid}`);
  assert.deepEqual(parsePayload(datasetPayload("2026-10-30", ROOT, cid)), { kind: "dataset", day: "2026-10-30", sha256: ROOT, cid });
  assert.equal(parsePayload("0x"), null);
  assert.equal(parsePayload(`ROINT-ANCHOR:v1:${ROOT.slice(1)}`), null);
});

test("dataset lines are stable", () => {
  assert.equal(
    datasetLine({ ts: new Date("2026-10-30T14:50:04.694Z"), nodeId: "410ba37ea7baab98", sensor: "MQ-135", gpio: 34, adcRaw: 550, adcPinMv: 598, flag: "warming", uploadHash: ROOT }),
    `2026-10-30T14:50:04.694Z,410ba37ea7baab98,MQ-135,34,550,598,warming,${ROOT}`,
  );
});

test("completed days exclude today", () => {
  assert.deepEqual(completedDays(new Date("2026-10-29T23:00:00Z"), new Date("2026-10-31T01:00:00Z")), ["2026-10-29", "2026-10-30"]);
  assert.deepEqual(completedDays(new Date("2026-10-31T00:10:00Z"), new Date("2026-10-31T01:00:00Z")), []);
});
