import { networkDb, type EventDoc } from "@/app/lib/network-db";
import { hiddenNodeIds, visibleNodes } from "@/app/lib/demo-server";
import { isHex } from "@/app/lib/node-crypto";
import { fail, ok, pageInfo, paging, place, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** Smell events, newest first; filters: node, labelled. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const paged = paging(params);
  if (typeof paged === "string") return fail(400, paged);
  const node = params.get("node");
  const labelled = params.get("labelled");
  if (node && !isHex(node, 16)) return fail(400, "node must be a 16-hex node ID.");
  if (labelled && labelled !== "true" && labelled !== "false") return fail(400, "labelled must be true or false.");
  const filter: Record<string, unknown> = {};
  if (node) filter.nodeId = node;
  if (labelled) filter.label = labelled === "true" ? { $ne: null } : null;
  try {
    const db = await networkDb();
    Object.assign(filter, visibleNodes("nodeId", await hiddenNodeIds(db)), node ? { nodeId: node } : {});
    const events = db.collection<EventDoc>("events");
    const [rows, total] = await Promise.all([
      events.find(filter, { sort: { endedAt: -1 }, skip: (paged.page - 1) * paged.limit, limit: paged.limit }).toArray(),
      events.countDocuments(filter),
    ]);
    return ok(
      rows.map((event) => ({
        id: event._id!.toHexString(),
        node: event.nodeId,
        sensor: event.sensor,
        startedAt: event.startedAt.toISOString(),
        endedAt: event.endedAt.toISOString(),
        peakRatio: event.peakRatio,
        durationS: event.durationS,
        features: event.features,
        label: event.label?.name ?? null,
        prediction: event.prediction ? { label: event.prediction.label, confidence: event.prediction.confidence } : null,
        place: place(event),
      })),
      pageInfo(paged.page, paged.limit, total),
    );
  } catch {
    return fail(503, "The network database is unavailable.");
  }
}
