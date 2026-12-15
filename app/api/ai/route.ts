import { SMELL_LABELS, MIN_EXAMPLES } from "@/app/lib/knn";
import { networkDb, type EventDoc } from "@/app/lib/network-db";
import { modelReport } from "@/app/lib/smell-model";

/** The community smell model: training data, honest accuracy, and recent predictions. */
export async function GET() {
  try {
    const db = await networkDb();
    const events = db.collection<EventDoc>("events");
    const [report, totalEvents, predicted, recent] = await Promise.all([
      modelReport(db),
      events.estimatedDocumentCount(),
      events.countDocuments({ prediction: { $ne: null }, label: null }),
      events.find({ $or: [{ prediction: { $ne: null } }, { label: { $ne: null } }] }, { sort: { endedAt: -1 }, limit: 12 }).toArray(),
    ]);
    return Response.json(
      {
        model: "k-nearest neighbours (k = 3) on event shape features",
        features: ["log peak ratio", "log mean ratio", "log10 duration", "log ratio on the node's other sensor"],
        classes: SMELL_LABELS,
        minExamples: MIN_EXAMPLES,
        ...report,
        totalEvents,
        predicted,
        recent: recent.map((event) => ({
          id: event._id!.toHexString(),
          nodeId: event.nodeId,
          city: event.city,
          country: event.country,
          sensor: event.sensor,
          peakRatio: event.peakRatio,
          endedAt: event.endedAt.toISOString(),
          label: event.label?.name ?? null,
          prediction: event.prediction,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read model report.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
