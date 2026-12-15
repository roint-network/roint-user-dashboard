import { networkDb, type NodeDoc, type SessionDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { settleSessions } from "@/app/lib/session-server";
import { fail, ok, pageInfo, paging, place, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

const STATUSES = ["unverified", "calibrated", "rejected", "expired", "failed", "waiting", "running"];

/** Sample sessions, newest first; filters: node, label, status, origin. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const paged = paging(params);
  if (typeof paged === "string") return fail(400, paged);
  const node = params.get("node");
  const label = params.get("label");
  const status = params.get("status");
  const origin = params.get("origin") ?? "all";
  if (node && !isHex(node, 16)) return fail(400, "node must be a 16-hex node ID.");
  if (label && label.length > 60) return fail(400, "label is too long.");
  if (status && !STATUSES.includes(status)) return fail(400, `status must be one of ${STATUSES.join(", ")}.`);
  if (!["all", "real", "simulated"].includes(origin)) return fail(400, "origin must be real, simulated, or all.");
  try {
    const db = await networkDb();
    await settleSessions(db, node ? { nodeId: node } : {});
    const simulated = new Set((await db.collection<NodeDoc>("nodes").find({ simulated: true }, { projection: { _id: 1 } }).toArray()).map((item) => item._id));
    const filter: Record<string, unknown> = {};
    if (node) filter.nodeId = node;
    if (label) filter.label = label;
    if (status) filter.status = status;
    if (origin === "simulated") filter.nodeId = node ? (simulated.has(node) ? node : "none") : { $in: [...simulated] };
    else if (origin === "real") filter.nodeId = node ? (simulated.has(node) ? "none" : node) : { $nin: [...simulated] };
    const sessions = db.collection<SessionDoc>("sessions");
    const [rows, total] = await Promise.all([
      sessions.find(filter, { sort: { createdAt: -1 }, skip: (paged.page - 1) * paged.limit, limit: paged.limit, projection: { channels: 0, code: 0 } }).toArray(),
      sessions.countDocuments(filter),
    ]);
    return ok(
      rows.map((session) => ({
        id: session._id!.toHexString(),
        node: session.nodeId,
        kind: session.kind,
        label: session.label,
        labelName: session.labelName,
        variant: session.variant,
        status: session.status,
        createdAt: session.createdAt.toISOString(),
        place: place(session),
        simulated: simulated.has(session.nodeId),
      })),
      pageInfo(paged.page, paged.limit, total),
    );
  } catch {
    return fail(503, "The network database is unavailable.");
  }
}
