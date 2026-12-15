import { networkDb, type EventDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";

/** Smell events, newest first. Optional ?node=<id>. */
export async function GET(request: Request) {
  const node = new URL(request.url).searchParams.get("node");
  if (node && !isHex(node, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  try {
    const db = await networkDb();
    const events = await db
      .collection<EventDoc>("events")
      .find(node ? { nodeId: node } : {}, { sort: { endedAt: -1 }, limit: 50 })
      .toArray();
    return Response.json(
      {
        events: events.map((event) => ({
          id: event._id!.toHexString(),
          nodeId: event.nodeId,
          owner: event.owner,
          sensor: event.sensor,
          startedAt: event.startedAt.toISOString(),
          endedAt: event.endedAt.toISOString(),
          durationS: event.durationS,
          peakRatio: event.peakRatio,
          meanRatio: event.meanRatio,
          prediction: event.prediction,
          label: event.label ? { name: event.label.name, at: event.label.at.toISOString() } : null,
          city: event.city,
          country: event.country,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read events.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
