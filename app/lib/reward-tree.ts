// Cumulative reward Merkle tree for the on-chain RewardDistributor. Leaves follow
// OpenZeppelin's StandardMerkleTree (double-hashed abi.encode(address, uint256)) with
// sorted-pair hashing, so anyone can rebuild and check a root with standard tools.

import { createHash } from "node:crypto";
import { concat, encodeAbiParameters, getAddress, keccak256, type Hex } from "viem";

/** Off-chain reward units are micro-tROINT; the token has 18 decimals. */
export const UNIT_TO_WEI = BigInt(10) ** BigInt(12);

export type RewardEntry = { account: string; cumulative: bigint };

export function rewardLeaf(account: string, cumulative: bigint): Hex {
  return keccak256(keccak256(encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [getAddress(account), cumulative])));
}

function hashPair(a: Hex, b: Hex): Hex {
  return BigInt(a) < BigInt(b) ? keccak256(concat([a, b])) : keccak256(concat([b, a]));
}

/** Entries in a canonical order (by checksummed address), so the same balances give the same root. */
export function canonicalEntries(entries: RewardEntry[]): RewardEntry[] {
  return entries
    .filter((entry) => entry.cumulative > BigInt(0))
    .map((entry) => ({ account: getAddress(entry.account), cumulative: entry.cumulative }))
    .sort((a, b) => (a.account.toLowerCase() < b.account.toLowerCase() ? -1 : 1));
}

export function buildRewardTree(input: RewardEntry[]) {
  const entries = canonicalEntries(input);
  const layers: Hex[][] = [entries.map((entry) => rewardLeaf(entry.account, entry.cumulative))];
  while (layers.at(-1)!.length > 1) {
    const prev = layers.at(-1)!;
    const next: Hex[] = [];
    for (let i = 0; i < prev.length; i += 2) next.push(i + 1 < prev.length ? hashPair(prev[i]!, prev[i + 1]!) : prev[i]!);
    layers.push(next);
  }
  const root = (layers.at(-1)?.[0] ?? `0x${"0".repeat(64)}`) as Hex;
  const total = entries.reduce((sum, entry) => sum + entry.cumulative, BigInt(0));
  const proof = (account: string): Hex[] | null => {
    let index = entries.findIndex((entry) => entry.account.toLowerCase() === account.toLowerCase());
    if (index < 0) return null;
    const out: Hex[] = [];
    for (let level = 0; level < layers.length - 1; level += 1) {
      const sibling = index ^ 1;
      if (sibling < layers[level]!.length) out.push(layers[level]![sibling]!);
      index >>= 1;
    }
    return out;
  };
  return { entries, root, total, proof };
}

/** Same check as OpenZeppelin MerkleProof.verify, for tests and independent verification. */
export function verifyRewardProof(root: Hex, account: string, cumulative: bigint, proof: Hex[]): boolean {
  return proof.reduce((hash, sibling) => hashPair(hash, sibling), rewardLeaf(account, cumulative)) === root;
}

/** sha256 of the published list ("address,cumulativeWei" lines), committed on-chain with the root. */
export function rewardDataHash(entries: RewardEntry[]): Hex {
  const text = canonicalEntries(entries).map((entry) => `${entry.account},${entry.cumulative}\n`).join("");
  return `0x${createHash("sha256").update(text).digest("hex")}`;
}
