import { networkDb, type NodeDoc, type ReadingDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { fail, ok, pageInfo, paging, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

const DAY = 24 * 3600 * 1000;

/** Raw readings of one node in a window of at most 7 days (default: the last 24 hours), oldest first. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return fail(400, "A node ID is 16 hex characters.");
  const params = new URL(request.url).searchParams;
  const paged = paging(params, 1000, 500);
  if (typeof paged === "string") return fail(400, paged);
  const to = params.get("to") ? new Date(params.get("to")!) : new Date();
  const from = params.get("from") ? new Date(params.get("from")!) : new Date(to.getTime() - DAY);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) return fail(400, "from and to must be ISO times with from before to.");
  if (to.getTime() - from.getTime() > 7 * DAY) return fail(400, "The window can be at most 7 days.");
  const sensorParam = params.get("sensor");
  if (sensorParam && sensorParam !== "MQ-135" && sensorParam !== "MQ-3") return fail(400, "sensor must be MQ-135 or MQ-3.");
  const sensor = sensorParam as ReadingDoc["sensor"] | null;
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id }, { projection: { status: 1 } });
    if (!node || node.status === "revoked") return fail(404, "Node not found.");
    const filter = { nodeId: id, ts: { $gte: from, $lt: to }, ...(sensor ? { sensor } : {}) };
    const readings = db.collection<ReadingDoc>("readings");
    const [rows, total] = await Promise.all([
      readings.find(filter, { sort: { ts: 1, gpio: 1 }, skip: (paged.page - 1) * paged.limit, limit: paged.limit, projection: { _id: 0, ts: 1, sensor: 1, gpio: 1, adcRaw: 1, adcPinMv: 1, flag: 1, uploadHash: 1 } }).toArray(),
      readings.countDocuments(filter),
    ]);
    return ok(
      rows.map((row) => ({ ts: row.ts.toISOString(), sensor: row.sensor, gpio: row.gpio, raw: row.adcRaw, pinMv: row.adcPinMv ?? null, flag: row.flag ?? null, upload: row.uploadHash })),
      pageInfo(paged.page, paged.limit, total),
    );
  } catch {
    return fail(503, "The network database is unavailable.");
  }
}
