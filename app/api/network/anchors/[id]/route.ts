import { ObjectId } from "mongodb";
import { connection } from "next/server";
import { chainClients } from "@/app/lib/chain";
import { ipfsGateway } from "@/app/lib/ipfs";
import { commitmentPayload } from "@/app/lib/anchor";
import { anchorPayload, datasetPayload, modelPayload, parsePayload } from "@/app/lib/chain-proof";
import { toLiveAnchor } from "@/app/lib/live-server";
import { networkDb, type AnchorDoc, type ReadingDoc } from "@/app/lib/network-db";
import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

const PAGE = 100;

/**
 * One on-chain commitment, checked live against the chain: the transaction is fetched from
 * the RPC and its data must decode to exactly this batch's root (or this day's dataset hash).
 * For upload batches, also lists the uploads it covers (?offset= to page).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return Response.json({ error: "Invalid batch ID." }, { status: 400 });
  const offset = Math.max(0, Number(new URL(request.url).searchParams.get("offset")) || 0);
  try {
    const db = await networkDb();
    const anchor = await db.collection<AnchorDoc>("anchors").findOne({ _id: new ObjectId(id) });
    if (!anchor) return Response.json({ error: "Batch not found." }, { status: 404 });
    const settings = await getSettings();
    const target = activeChain(settings);
    const expected = commitmentPayload(anchor);

    let onChain: Record<string, unknown> | null = null;
    if (anchor.txHash) {
      const sameChain = !anchor.chainId || anchor.chainId === target.chainId;
      const { publicClient } = chainClients(target);
      const tx = sameChain ? await publicClient.getTransaction({ hash: anchor.txHash as `0x${string}` }).catch(() => null) : null;
      const receipt = tx ? await publicClient.getTransactionReceipt({ hash: anchor.txHash as `0x${string}` }).catch(() => null) : null;
      const decoded = tx ? parsePayload(tx.input) : null;
      const committed = decoded ? (decoded.kind === "anchor" ? decoded.root : decoded.kind === "model" ? decoded.fingerprint : decoded.sha256) : null;
      onChain = {
        checkedAt: new Date().toISOString(),
        sameChain,
        found: Boolean(tx),
        mined: Boolean(receipt && receipt.status === "success"),
        blockNumber: receipt ? Number(receipt.blockNumber) : null,
        from: tx?.from ?? null,
        to: tx?.to ?? null,
        expectedData: expected,
        decodedData: tx ? (decoded ? (decoded.kind === "anchor" ? anchorPayload(decoded.root) : decoded.kind === "model" ? modelPayload(decoded.id, decoded.version, decoded.fingerprint) : datasetPayload(decoded.day, decoded.sha256, decoded.cid)) : "(not a ROInt commitment)") : null,
        matches: committed === anchor.root,
      };
    }

    const leaves =
      anchor.kind === "dataset" || anchor.kind === "model"
        ? []
        : await db
            .collection<ReadingDoc>("readings")
            .aggregate<{ _id: string; ts: Date; nodeId: string; flags: string[] }>([
              { $match: { anchorId: anchor._id } },
              { $group: { _id: "$uploadHash", ts: { $min: "$ts" }, nodeId: { $first: "$nodeId" }, flags: { $push: "$flag" } } },
              { $sort: { ts: 1, _id: 1 } },
              { $skip: offset },
              { $limit: PAGE },
            ])
            .toArray();
    return Response.json(
      {
        anchor: toLiveAnchor(anchor),
        firstTs: anchor.firstTs.toISOString(),
        lastTs: anchor.lastTs.toISOString(),
        explorerUrl: target.explorerUrl,
        ipfs: anchor.dataset?.cid ? `${ipfsGateway()}/ipfs/${anchor.dataset.cid}` : null,
        onChain,
        uploads: leaves.map((leaf, index) => ({ index: offset + index, hash: leaf._id, ts: leaf.ts.toISOString(), nodeId: leaf.nodeId, valid: leaf.flags.every((flag) => flag === "ok") })),
        page: { offset, size: PAGE, more: leaves.length === PAGE },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read batch.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
