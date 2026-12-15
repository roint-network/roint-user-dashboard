import assert from "node:assert/strict";
import test from "node:test";
import { formatUnits18, shortAddress } from "../app/lib/format.ts";

const ONE = BigInt(10) ** BigInt(18);

test("formats whole 18-decimal amounts without a fraction", () => {
  assert.equal(formatUnits18(BigInt(0)), "0");
  assert.equal(formatUnits18(BigInt(25) * ONE), "25");
});

test("keeps up to four decimals and rounds down", () => {
  assert.equal(formatUnits18(ONE + ONE / BigInt(2)), "1.5");
  // 1.99999 must not round up to 2.
  assert.equal(formatUnits18(ONE * BigInt(2) - ONE / BigInt(100000)), "1.9999");
  assert.equal(formatUnits18(BigInt(1)), "0");
});

test("shortens addresses for display", () => {
  assert.equal(shortAddress("0x1234567890abcdef1234567890abcdef12345678"), "0x1234…5678");
});
