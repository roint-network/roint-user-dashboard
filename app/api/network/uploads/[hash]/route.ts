import { connection } from "next/server";
import { toLiveAnchor } from "@/app/lib/live-server";
import { merkleProof, verifyProof } from "@/app/lib/merkle";
import { networkDb, type AnchorDoc, type NodeDoc, type ReadingDoc, type UploadDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { nodeIdentity } from "@/app/lib/node-identity";

/**
 * One signed upload: its readings and quality, the node and wallet behind it, and, once
 * sealed, the Merkle batch with an inclusion proof that anyone can check against the root.
 */
export async function GET(_request: Request, context: { params: Promise<{ hash: string }> }) {
  await connection();
  const { hash } = await context.params;
  if (!isHex(hash, 64)) return Response.json({ error: "An upload hash is 64 hex characters." }, { status: 400 });
  try {
    const db = await networkDb();
    const readingsCol = db.collection<ReadingDoc>("readings");
    const [upload, readings] = await Promise.all([
      db.collection<UploadDoc>("uploads").findOne({ _id: hash }),
      readingsCol.find({ uploadHash: hash }, { sort: { gpio: 1 } }).toArray(),
    ]);
    if (!upload && readings.length === 0) return Response.json({ error: "Upload not found." }, { status: 404 });
    const nodeId = upload?.nodeId ?? readings[0]!.nodeId;
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: nodeId });
    if (node?.status === "revoked") return Response.json({ error: "Upload not found." }, { status: 404 });

    const anchorId = readings.find((reading) => reading.anchorId)?.anchorId ?? null;
    let batch = null;
    if (anchorId) {
      const anchor = await db.collection<AnchorDoc>("anchors").findOne({ _id: anchorId });
      if (anchor) {
        // Same leaf order as sealing: first arrival time, then hash.
        const leaves = await readingsCol
          .aggregate<{ _id: string }>([
            { $match: { anchorId } },
            { $group: { _id: "$uploadHash", ts: { $min: "$ts" } } },
            { $sort: { ts: 1, _id: 1 } },
          ])
          .toArray();
        const ordered = leaves.map((leaf) => leaf._id);
        const index = ordered.indexOf(hash);
        const proof = index >= 0 ? merkleProof(ordered, index) : [];
        batch = {
          ...toLiveAnchor(anchor),
          leafIndex: index,
          proof,
          proofValid: index >= 0 && verifyProof(hash, proof, anchor.root),
        };
      }
    }

    const ts = upload?.ts ?? readings[0]!.ts;
    return Response.json(
      {
        hash,
        ts: ts.toISOString(),
        nodeId,
        ...nodeIdentity({ id: nodeId, name: node?.name, avatar: node?.avatar, verifiedAt: node?.verifiedAt }),
        owner: node?.owner ?? null,
        city: node?.city ?? null,
        country: node?.country ?? null,
        countryCode: node?.countryCode ?? null,
        firmware: upload?.firmware ?? null,
        valid: upload?.valid ?? (readings.length > 0 && readings.every((reading) => reading.flag === "ok")),
        reward: typeof upload?.reward === "number" ? upload.reward : null,
        readings: readings.map((reading) => ({ sensor: reading.sensor, gpio: reading.gpio, adcRaw: reading.adcRaw, adcPinMv: reading.adcPinMv, flag: reading.flag })),
        batch,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read upload.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
