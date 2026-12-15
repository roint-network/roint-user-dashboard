import { connection } from "next/server";
import { toLiveAnchor } from "@/app/lib/live-server";
import { ipfsGateway } from "@/app/lib/ipfs";
import { networkDb, type AnchorDoc, type DatasetDoc } from "@/app/lib/network-db";

/** Daily open datasets, newest first, each with its SHA-256 and the transaction that commits to it. */
export async function GET() {
  await connection();
  try {
    const db = await networkDb();
    const datasets = await db.collection<DatasetDoc>("datasets").find({}, { sort: { _id: -1 }, limit: 120 }).toArray();
    const anchors = new Map(
      (await db.collection<AnchorDoc>("anchors").find({ _id: { $in: datasets.map((item) => item.anchorId).filter((value) => value !== null) } }).toArray()).map((anchor) => [anchor._id!.toHexString(), anchor]),
    );
    return Response.json(
      {
        datasets: datasets.map((item) => {
          const anchor = item.anchorId ? anchors.get(item.anchorId.toHexString()) : undefined;
          return {
            day: item._id,
            sha256: item.sha256,
            rows: item.rows,
            bytes: item.bytes,
            download: `/api/network/datasets/${item._id}`,
            cid: item.cid ?? null,
            ipfs: item.cid ? `${ipfsGateway()}/ipfs/${item.cid}` : null,
            anchor: anchor ? toLiveAnchor(anchor) : null,
          };
        }),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not list datasets.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
