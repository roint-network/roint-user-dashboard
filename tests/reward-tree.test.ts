import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRewardTree, rewardDataHash, verifyRewardProof, UNIT_TO_WEI } from "../app/lib/reward-tree.ts";

const accounts = Array.from({ length: 7 }, (_, i) => `0x${(i + 1).toString(16).padStart(40, "a")}`);

test("every account's proof verifies against the root, for odd and even sizes", () => {
  for (const size of [1, 2, 3, 7]) {
    const entries = accounts.slice(0, size).map((account, i) => ({ account, cumulative: BigInt(i + 1) * UNIT_TO_WEI * BigInt(1_000_000) }));
    const tree = buildRewardTree(entries);
    for (const entry of tree.entries) assert.ok(verifyRewardProof(tree.root, entry.account, entry.cumulative, tree.proof(entry.account)!), `size ${size}`);
    assert.equal(tree.total, entries.reduce((sum, entry) => sum + entry.cumulative, BigInt(0)));
  }
});

test("proofs don't verify for another account or amount", () => {
  const tree = buildRewardTree(accounts.slice(0, 4).map((account) => ({ account, cumulative: BigInt(5) })));
  const proof = tree.proof(accounts[0]!)!;
  assert.equal(verifyRewardProof(tree.root, accounts[1]!, BigInt(5), proof), false);
  assert.equal(verifyRewardProof(tree.root, accounts[0]!, BigInt(6), proof), false);
  assert.equal(tree.proof("0x000000000000000000000000000000000000dEaD"), null);
});

test("the root doesn't depend on input order or address case, and zero balances are left out", () => {
  const a = buildRewardTree([{ account: accounts[0]!, cumulative: BigInt(3) }, { account: accounts[1]!, cumulative: BigInt(4) }, { account: accounts[2]!, cumulative: BigInt(0) }]);
  const b = buildRewardTree([{ account: accounts[1]!.toUpperCase().replace("0X", "0x"), cumulative: BigInt(4) }, { account: accounts[0]!, cumulative: BigInt(3) }]);
  assert.equal(a.root, b.root);
  assert.equal(a.entries.length, 2);
  assert.equal(rewardDataHash(a.entries), rewardDataHash(b.entries));
});

test("matches the leaves and root computed independently with ethers (as the contract tests do)", () => {
  // Reference values from ethers: keccak256(keccak256(abi.encode(address, uint256))) and a sorted pair.
  const one = buildRewardTree([{ account: "0x1111111111111111111111111111111111111111", cumulative: BigInt(10) ** BigInt(18) }]);
  assert.equal(one.root, "0xb38ec842db1cd54e5e5ce48491f1a404551e9726ebda349d0478e189e0996dd4");
  assert.deepEqual(one.proof("0x1111111111111111111111111111111111111111"), []);
  const two = buildRewardTree([
    { account: "0xdfAeC4F07E5d89612464d74Babf88ddE216D4738", cumulative: BigInt(2) * BigInt(10) ** BigInt(18) },
    { account: "0x1111111111111111111111111111111111111111", cumulative: BigInt(10) ** BigInt(18) },
  ]);
  assert.equal(two.root, "0x146bc965522d6aa9df0ba9caa5049e18e6c7360fe27d2c6f829850937ae36cc0");
});
