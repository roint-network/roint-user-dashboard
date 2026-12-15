import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import {
  CHALLENGE_PREFIX,
  nodeIdFromPublicKey,
  ownershipMessage,
  verifyDeviceSignature,
} from "../app/lib/node-crypto.ts";

// Same key type and encoding the firmware uses: P-256, uncompressed point, DER signature over SHA-256.
function deviceKey() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" });
  const point = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, "base64url"), Buffer.from(jwk.y!, "base64url")]);
  return {
    publicKeyHex: point.toString("hex"),
    signHex: (data: string) => sign("sha256", Buffer.from(data), { key: privateKey, dsaEncoding: "der" }).toString("hex"),
  };
}

test("accepts a device signature over the challenge", () => {
  const device = deviceKey();
  const message = CHALLENGE_PREFIX + "ab".repeat(32);
  assert.equal(verifyDeviceSignature(device.publicKeyHex, message, device.signHex(message)), true);
});

test("rejects a signature from another device or over other data", () => {
  const device = deviceKey();
  const other = deviceKey();
  const message = CHALLENGE_PREFIX + "cd".repeat(32);
  assert.equal(verifyDeviceSignature(device.publicKeyHex, message, other.signHex(message)), false);
  assert.equal(verifyDeviceSignature(device.publicKeyHex, message + "x", device.signHex(message)), false);
});

test("rejects malformed keys and signatures without throwing", () => {
  assert.equal(verifyDeviceSignature("04", "x", "00"), false);
  assert.equal(verifyDeviceSignature("zz".repeat(65), "x", "3044"), false);
});

test("node ID is the first 8 bytes of SHA-256(public key)", () => {
  const id = nodeIdFromPublicKey("04" + "11".repeat(64));
  assert.match(id, /^[0-9a-f]{16}$/);
  assert.equal(id, nodeIdFromPublicKey("04" + "11".repeat(64)));
});

test("ownership message names the node and challenge", () => {
  assert.equal(ownershipMessage("aa", "bb"), "ROInt.network node ownership\nNode: aa\nChallenge: bb");
});

test("DER signatures convert to low-s r/s that still verify", async () => {
  const { generateKeyPairSync, sign, verify, createPublicKey } = await import("node:crypto");
  const { derToLowS, publicKeyXY } = await import("../app/lib/node-crypto.ts");
  const N = BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551");
  for (let i = 0; i < 20; i += 1) {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    const der = sign("sha256", Buffer.from(`m${i}`), { key: privateKey, dsaEncoding: "der" });
    const { r, s } = derToLowS(der.toString("hex"));
    assert.ok(BigInt(s) <= N / BigInt(2));
    const raw = Buffer.concat([Buffer.from(r.slice(2), "hex"), Buffer.from(s.slice(2), "hex")]);
    assert.ok(verify("sha256", Buffer.from(`m${i}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, raw));
    const jwk = publicKey.export({ format: "jwk" });
    const hex = `04${Buffer.from(jwk.x!, "base64url").toString("hex")}${Buffer.from(jwk.y!, "base64url").toString("hex")}`;
    const { qx, qy } = publicKeyXY(hex);
    assert.equal(createPublicKey({ key: { kty: "EC", crv: "P-256", x: Buffer.from(qx.slice(2), "hex").toString("base64url"), y: Buffer.from(qy.slice(2), "hex").toString("base64url") }, format: "jwk" }).export({ format: "jwk" }).x, jwk.x);
  }
});
