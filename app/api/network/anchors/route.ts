import { connection } from "next/server";
import { toLiveAnchor } from "@/app/lib/live-server";
import { networkDb, type AnchorDoc } from "@/app/lib/network-db";
import { getSettings } from "@/app/lib/settings-server";

const STATUS: Record<string, AnchorDoc["status"][]> = {
  confirmed: ["confirmed"],
  sent: ["submitted"],
  queued: ["awaiting-key", "failed"],
};

/**
 * Sealed Merkle batches and dataset commitments, newest first, a page at a time.
 * ?page (1-based), ?limit (max 200), ?kind=uploads|dataset, ?status=confirmed|sent|queued.
 */
export async function GET(request: Request) {
  await connection();
  const params = new URL(request.url).searchParams;
  const limit = Math.min(200, Math.max(1, Number(params.get("limit")) || 25));
  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const kind = params.get("kind");
  const status = params.get("status");
  const filter: Record<string, unknown> = {};
  // Commitments made before datasets existed have no kind: they are upload batches.
  if (kind === "dataset" || kind === "model") filter.kind = kind;
  else if (kind === "uploads") filter.kind = { $nin: ["dataset", "model"] };
  if (status && STATUS[status]) filter.status = { $in: STATUS[status] };
  try {
    const db = await networkDb();
    const settings = await getSettings();
    const anchorsCollection = db.collection<AnchorDoc>("anchors");
    const [anchors, matching, total, byStatus, pending] = await Promise.all([
      anchorsCollection.find(filter, { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }).toArray(),
      anchorsCollection.countDocuments(filter),
      anchorsCollection.estimatedDocumentCount(),
      anchorsCollection.aggregate<{ _id: AnchorDoc["status"]; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray(),
      db.collection("readings").distinct("uploadHash", { anchorId: { $exists: false } }),
    ]);
    const count = (statuses: AnchorDoc["status"][]) => byStatus.filter((row) => statuses.includes(row._id)).reduce((sum, row) => sum + row.n, 0);
    const newest = await anchorsCollection.findOne({}, { sort: { createdAt: -1 }, projection: { createdAt: 1 } });
    const latest = newest?.createdAt.getTime() ?? null;
    return Response.json(
      {
        anchors: anchors.map(toLiveAnchor),
        total,
        matching,
        page,
        pageSize: limit,
        pages: Math.max(1, Math.ceil(matching / limit)),
        counts: { confirmed: count(STATUS.confirmed!), sent: count(STATUS.sent!), queued: count(STATUS.queued!) },
        pendingUploads: pending.length,
        anchoringEnabled: settings.anchoringEnabled,
        intervalMinutes: settings.anchorIntervalMinutes,
        // Sealing runs on the first upload after the interval, so this is the earliest time.
        nextDueAt: settings.anchoringEnabled && latest ? new Date(latest + settings.anchorIntervalMinutes * 60_000).toISOString() : null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read anchors.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
