import { networkDb, ONLINE_WINDOW_MS, type NodeDoc, type ReadingDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { nodeIdentity } from "@/app/lib/node-identity";

/** Public view of one node: status, location (city level), and its latest readings. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id });
    if (!node || node.status === "revoked") return Response.json({ error: "Node not found." }, { status: 404 });
    const readings = await db
      .collection<ReadingDoc>("readings")
      .find({ nodeId: id }, { sort: { ts: -1 }, limit: 240, projection: { _id: 0, ts: 1, sensor: 1, gpio: 1, adcRaw: 1, adcPinMv: 1, flag: 1 } })
      .toArray();
    const online = Boolean(node.lastSeenAt && Date.now() - node.lastSeenAt.getTime() < ONLINE_WINDOW_MS);
    return Response.json(
      {
        id: node._id,
        ...nodeIdentity({ id: node._id, name: node.name, avatar: node.avatar, verifiedAt: node.verifiedAt }),
        simulated: Boolean(node.simulated),
        verification: node.verifiedAt ? "approved" : node.verification?.status ?? "none",
        onChain: node.onChain ? { registry: node.onChain.registry, chainId: node.onChain.chainId, status: node.onChain.status, txHash: node.onChain.txHash, blockNumber: node.onChain.blockNumber } : null,
        claimedOnChainReady: Boolean(node.claim),
        purpose: node.purpose ?? "environment",
        calibration: { blank: node.calibration?.blank?.at.toISOString() ?? null, reference: node.calibration?.reference?.at.toISOString() ?? null },
        verifiedAt: node.verifiedAt?.toISOString() ?? null,
        owner: node.owner,
        board: node.board,
        chip: node.chip,
        firmware: node.firmware,
        sensors: node.sensors,
        country: node.country,
        city: node.city,
        createdAt: node.createdAt.toISOString(),
        lastSeenAt: node.lastSeenAt?.toISOString() ?? null,
        online,
        rssi: node.rssi ?? null,
        status: node.status === "suspended" ? "suspended" : "active",
        air: node.air ?? {},
        rewardUnits: node.rewardUnits ?? 0,
        validUploads: node.validUploads ?? 0,
        totalUploads: node.totalUploads ?? 0,
        restarts15m: (node.boots ?? []).filter((boot) => Date.now() - boot.at.getTime() < 15 * 60 * 1000).length,
        lastResetReason: node.boots?.at(-1)?.reason ?? null,
        readings: readings.reverse().map((reading) => ({ ...reading, ts: reading.ts.toISOString() })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read node.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
