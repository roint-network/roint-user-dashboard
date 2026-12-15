import { isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type ActivityDoc, type NodeDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { isNodeAvatar, nodeIdentity, nodeIdentityMessage, nodeNameProblem } from "@/app/lib/node-identity";

/** A signed name change is accepted within this window of when it was issued. */
const MAX_SKEW_MS = 10 * 60 * 1000;

/**
 * The node's owner sets its name and avatar. The wallet signs the exact change with a
 * timestamp, so only the owner can make it and an old signature can't be replayed later.
 * `name: null` goes back to the automatic name.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  let body: { name?: unknown; avatar?: unknown; issuedAt?: unknown; signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  // The name must already be in standard form: it is exactly what the wallet signed.
  const name = body.name === null ? null : typeof body.name === "string" ? body.name : undefined;
  if (name === undefined) return Response.json({ error: "Give a name, or null for the automatic one." }, { status: 400 });
  const problem = name === null ? null : nodeNameProblem(name);
  if (problem) return Response.json({ error: problem }, { status: 400 });
  if (!isNodeAvatar(body.avatar)) return Response.json({ error: "Choose one of the listed avatars." }, { status: 400 });
  if (typeof body.issuedAt !== "string" || Number.isNaN(Date.parse(body.issuedAt)) || Math.abs(Date.now() - Date.parse(body.issuedAt)) > MAX_SKEW_MS) {
    return Response.json({ error: "This change has expired. Try again." }, { status: 400 });
  }
  if (typeof body.signature !== "string" || !isEvmHex(body.signature)) return Response.json({ error: "A wallet signature is required." }, { status: 400 });

  try {
    const db = await networkDb();
    const nodes = db.collection<NodeDoc>("nodes");
    const node = await nodes.findOne({ _id: id });
    if (!node || node.status === "revoked") return Response.json({ error: "Node not found." }, { status: 404 });
    const ok = await verifyMessage({
      address: node.owner as `0x${string}`,
      message: nodeIdentityMessage(id, name, body.avatar, body.issuedAt),
      signature: body.signature as `0x${string}`,
    }).catch(() => false);
    if (!ok) return Response.json({ error: "Only the node's owner can rename it." }, { status: 401 });

    try {
      await nodes.updateOne(
        { _id: id },
        name === null
          ? { $set: { avatar: body.avatar, updatedAt: new Date() }, $unset: { name: "", nameLower: "" } }
          : { $set: { name, nameLower: name, avatar: body.avatar, updatedAt: new Date() } },
      );
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return Response.json({ error: `“${name}” is already taken. Try another name.` }, { status: 409 });
      throw error;
    }
    const identity = nodeIdentity({ id, name, avatar: body.avatar });
    if (name !== (node.name ?? null)) {
      await db.collection<ActivityDoc>("activity").insertOne({ ts: new Date(), kind: "joined", nodeId: id, text: `is now named “${identity.name}”`, ref: null });
    }
    return Response.json({ ok: true, ...identity });
  } catch (error) {
    console.error("Could not update node identity.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
