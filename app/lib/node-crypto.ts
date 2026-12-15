// Device identity and signature checks shared by node registration and ingestion.
// Must match roint-firmware/src/roint_node.cpp: P-256 keys, SHA-256 digests, DER signatures.

import { createHash, createPublicKey, randomBytes, verify } from "node:crypto";

export const CHALLENGE_PREFIX = "roint-node-challenge:";

const HEX = /^[0-9a-f]+$/;

export function isHex(value: unknown, length?: number): value is string {
  return typeof value === "string" && HEX.test(value) && (length === undefined || value.length === length);
}

/** Node ID = first 8 bytes of SHA-256(uncompressed public key), as hex. */
export function nodeIdFromPublicKey(publicKeyHex: string): string {
  return createHash("sha256").update(Buffer.from(publicKeyHex, "hex")).digest("hex").slice(0, 16);
}

export function newChallenge(): string {
  return randomBytes(32).toString("hex");
}

export { ownershipMessage } from "./ownership.ts";

/** Verifies a DER ECDSA P-256 signature made by a node over SHA-256(data). */
export function verifyDeviceSignature(publicKeyHex: string, data: string | Uint8Array, signatureHex: string): boolean {
  if (!isHex(publicKeyHex, 130) || !publicKeyHex.startsWith("04") || !isHex(signatureHex) || signatureHex.length > 144) {
    return false;
  }
  try {
    const point = Buffer.from(publicKeyHex, "hex");
    const key = createPublicKey({
      key: {
        kty: "EC",
        crv: "P-256",
        x: point.subarray(1, 33).toString("base64url"),
        y: point.subarray(33, 65).toString("base64url"),
      },
      format: "jwk",
    });
    const bytes = typeof data === "string" ? Buffer.from(data, "utf8") : data;
    return verify("sha256", bytes, { key, dsaEncoding: "der" }, Buffer.from(signatureHex, "hex"));
  } catch {
    return false;
  }
}

export function sha256Hex(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

// secp256r1 group order. On-chain verifiers (OpenZeppelin P256) accept only "low-s" signatures.
const P256_N = BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551");

/**
 * DER ECDSA signature → 32-byte r and s (0x-hex) with s normalized to the low half.
 * (r, n - s) is the same signature mathematically, so this never changes what was signed.
 */
export function derToLowS(signatureHex: string): { r: `0x${string}`; s: `0x${string}` } {
  const der = Buffer.from(signatureHex, "hex");
  if (der[0] !== 0x30) throw new Error("Not a DER signature.");
  let at = 2;
  const read = () => {
    if (der[at] !== 0x02) throw new Error("Malformed DER integer.");
    const length = der[at + 1]!;
    const value = der.subarray(at + 2, at + 2 + length);
    at += 2 + length;
    return BigInt(`0x${value.toString("hex") || "0"}`);
  };
  const r = read();
  let s = read();
  if (s > P256_N / BigInt(2)) s = P256_N - s;
  const hex = (value: bigint) => `0x${value.toString(16).padStart(64, "0")}` as `0x${string}`;
  return { r: hex(r), s: hex(s) };
}

/** Uncompressed public key (04 || x || y, hex) → x and y as 0x-hex. */
export function publicKeyXY(publicKeyHex: string): { qx: `0x${string}`; qy: `0x${string}` } {
  if (!isHex(publicKeyHex, 130) || !publicKeyHex.startsWith("04")) throw new Error("Not an uncompressed P-256 key.");
  return { qx: `0x${publicKeyHex.slice(2, 66)}`, qy: `0x${publicKeyHex.slice(66)}` };
}
