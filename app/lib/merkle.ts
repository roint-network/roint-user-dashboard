// Merkle root over upload hashes, so one on-chain transaction can commit to a whole batch.
// Leaves are the SHA-256 hashes of each signed upload body, in arrival order.

import { createHash } from "node:crypto";

function sha256(data: Buffer): Buffer {
  return createHash("sha256").update(data).digest();
}

export function merkleRoot(leavesHex: string[]): string {
  if (leavesHex.length === 0) throw new Error("A batch needs at least one upload.");
  let level: Buffer[] = leavesHex.map((leaf) => Buffer.from(leaf, "hex"));
  while (level.length > 1) {
    const next: Buffer[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i]!;
      const right = level[i + 1] ?? left; // duplicate the last node on odd levels
      next.push(sha256(Buffer.concat([left, right])));
    }
    level = next;
  }
  return level[0]!.toString("hex");
}

/** Proof that one leaf is in the batch: sibling hashes from leaf to root. */
export function merkleProof(leavesHex: string[], index: number): { sibling: string; right: boolean }[] {
  let level: Buffer[] = leavesHex.map((leaf) => Buffer.from(leaf, "hex"));
  let position = index;
  const proof: { sibling: string; right: boolean }[] = [];
  while (level.length > 1) {
    const isRight = position % 2 === 1;
    const siblingIndex = isRight ? position - 1 : position + 1;
    proof.push({ sibling: (level[siblingIndex] ?? level[position]!).toString("hex"), right: !isRight });
    const next: Buffer[] = [];
    for (let i = 0; i < level.length; i += 2) next.push(sha256(Buffer.concat([level[i]!, level[i + 1] ?? level[i]!])));
    level = next;
    position = Math.floor(position / 2);
  }
  return proof;
}

export function verifyProof(leafHex: string, proof: { sibling: string; right: boolean }[], rootHex: string): boolean {
  let hash: Buffer = Buffer.from(leafHex, "hex");
  for (const step of proof) {
    const sibling = Buffer.from(step.sibling, "hex");
    hash = sha256(step.right ? Buffer.concat([hash, sibling]) : Buffer.concat([sibling, hash]));
  }
  return hash.toString("hex") === rootHex;
}
