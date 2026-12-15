import assert from "node:assert/strict";
import { test } from "node:test";
import { looksLikeJpeg, qrMatchesNode, verificationMessage } from "../app/lib/verification.ts";

const ID = "410ba37ea7baab98";

test("a QR code matches only its own node's page", () => {
  assert.ok(qrMatchesNode(`https://roint.network/nodes/${ID}`, ID));
  assert.ok(qrMatchesNode(`http://192.168.1.91:3000/nodes/${ID}?from=sticker`, ID));
  assert.ok(!qrMatchesNode(`https://roint.network/nodes/${ID}00`, ID));
  assert.ok(!qrMatchesNode("https://roint.network/nodes/0000000000000000", ID));
  assert.ok(!qrMatchesNode(ID, ID));
});

test("the signed verification message binds node, both photos, and time", () => {
  assert.equal(
    verificationMessage(ID, { device: "aa", placement: "bb" }, "2026-10-31T00:00:00.000Z"),
    `ROInt.network node verification\nNode: ${ID}\nDevice photo: aa\nPlacement photo: bb\nIssued: 2026-10-31T00:00:00.000Z`,
  );
});

test("JPEG magic bytes", () => {
  assert.ok(looksLikeJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0])));
  assert.ok(!looksLikeJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47])));
});
