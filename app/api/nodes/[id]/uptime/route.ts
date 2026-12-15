import { networkDb, ONLINE_WINDOW_MS, type NodeDoc, type UploadDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { buildTimeline } from "@/app/lib/uptime";

const DAY = 24 * 60 * 60 * 1000;
const RANGES = { "24h": DAY, "7d": 7 * DAY, "30d": 30 * DAY, all: 90 * DAY } as const;
export type UptimeRange = keyof typeof RANGES;

/** A node's run history: when it ran, stopped, restarted or reconnected, over a time range. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  const range = new URL(request.url).searchParams.get("range") ?? "24h";
  if (!(range in RANGES)) return Response.json({ error: "range must be 24h, 7d, 30d or all." }, { status: 400 });
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id }, { projection: { status: 1, createdAt: 1, lastSeenAt: 1, boots: 1 } });
    if (!node || node.status === "revoked") return Response.json({ error: "Node not found." }, { status: 404 });
    const to = Date.now();
    // "all" is since joining, up to the last 90 days.
    const from = range === "all" ? Math.max(node.createdAt.getTime(), to - RANGES.all) : to - RANGES[range as UptimeRange];
    const uploads = await db
      .collection<UploadDoc>("uploads")
      .find({ nodeId: id, ts: { $gte: new Date(from) } }, { projection: { _id: 0, ts: 1, bootId: 1, uptimeMs: 1, resetReason: 1 }, sort: { ts: 1 } })
      .toArray();
    const timeline = buildTimeline({
      points: uploads.map((upload) => ({ ts: upload.ts.getTime(), bootId: upload.bootId ?? null, uptimeMs: upload.uptimeMs ?? null, resetReason: upload.resetReason ?? null })),
      boots: (node.boots ?? []).map((boot) => ({ at: boot.at.getTime(), reason: boot.reason })),
      from,
      to,
      joinedAt: node.createdAt.getTime(),
      online: Boolean(node.lastSeenAt && to - node.lastSeenAt.getTime() < ONLINE_WINDOW_MS),
    });
    return Response.json(
      { range, joinedAt: node.createdAt.getTime(), lastSeenAt: node.lastSeenAt?.getTime() ?? null, ...timeline },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not build the node's run history.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
