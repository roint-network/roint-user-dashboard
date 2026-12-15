import { networkDb, type NodeDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { nodeNameProblem, normalizeNodeName } from "@/app/lib/node-identity";

/** GET ?name=<name>[&node=<id>]: whether a name meets the standard and is free (or already this node's). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = normalizeNodeName(params.get("name") ?? "");
  const node = params.get("node");
  const problem = nodeNameProblem(name);
  if (problem) return Response.json({ name, available: false, reason: problem });
  try {
    const db = await networkDb();
    const holder = await db.collection<NodeDoc>("nodes").findOne({ nameLower: name }, { projection: { _id: 1 } });
    const available = !holder || (node !== null && isHex(node, 16) && holder._id === node);
    return Response.json({ name, available, reason: available ? null : "Already taken." }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Name check failed.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
