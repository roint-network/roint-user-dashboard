import { isAddress } from "viem";
import { networkDb, ONLINE_WINDOW_MS, type NodeDoc } from "@/app/lib/network-db";
import { nodeIdentity } from "@/app/lib/node-identity";

/** Nodes owned by a wallet: GET /api/nodes?owner=0x… */
export async function GET(request: Request) {
  const owner = new URL(request.url).searchParams.get("owner") ?? "";
  if (!isAddress(owner)) return Response.json({ error: "owner must be a wallet address." }, { status: 400 });
  try {
    const db = await networkDb();
    const nodes = await db
      .collection<NodeDoc>("nodes")
      .find({ owner: owner.toLowerCase() }, { sort: { createdAt: -1 } })
      .toArray();
    const onlineSince = Date.now() - ONLINE_WINDOW_MS;
    return Response.json(
      {
        nodes: nodes.map((node) => ({
          id: node._id,
          ...nodeIdentity({ id: node._id, name: node.name, avatar: node.avatar, verifiedAt: node.verifiedAt }),
          sensors: node.sensors.map((item) => item.sensor),
          purpose: node.purpose ?? "environment",
          firmware: node.firmware,
          city: node.city,
          country: node.country,
          lastSeenAt: node.lastSeenAt?.toISOString() ?? null,
          online: Boolean(node.lastSeenAt && node.lastSeenAt.getTime() >= onlineSince),
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not list nodes.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
