import { networkDb, type NodeDoc } from "@/app/lib/network-db";
import { nodeIdentity } from "@/app/lib/node-identity";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Search nodes by node ID, wallet address, city, or country. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
  if (q.length < 2 || q.length > 64) return Response.json({ results: [] });
  try {
    const db = await networkDb();
    // nosemgrep: detect-non-literal-regexp -- input is escaped and capped at 64 chars
    const pattern = new RegExp(escapeRegex(q), "i");
    const nodes = await db
      .collection<NodeDoc>("nodes")
      .find({ status: { $ne: "revoked" }, $or: [{ _id: { $regex: `^${escapeRegex(q)}` } }, { nameLower: pattern }, { owner: { $regex: `^${escapeRegex(q)}` } }, { city: pattern }, { country: pattern }] }, { limit: 12 })
      .toArray();
    return Response.json({
      results: nodes.map((node) => ({ id: node._id, ...nodeIdentity({ id: node._id, name: node.name, avatar: node.avatar, verifiedAt: node.verifiedAt }), owner: node.owner, city: node.city, country: node.country, sensors: node.sensors.map((s) => s.sensor) })),
    });
  } catch (error) {
    console.error("Search failed.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
