import { connection } from "next/server";
import { isAddress } from "viem";
import { networkDb, type NodeDoc, type ReadingDoc } from "@/app/lib/network-db";

const MAX_ROWS = 100_000;

/** The wallet's node readings for the last N days (default 7, max 30) as CSV. Same data the node pages show. */
export async function GET(request: Request, context: { params: Promise<{ address: string }> }) {
  await connection();
  const { address } = await context.params;
  if (!isAddress(address)) return Response.json({ error: "Invalid wallet address." }, { status: 400 });
  const days = Math.min(30, Math.max(1, Number(new URL(request.url).searchParams.get("days")) || 7));
  try {
    const db = await networkDb();
    const ids = await db.collection<NodeDoc>("nodes").distinct("_id", { owner: address.toLowerCase(), status: { $ne: "revoked" } });
    const cursor = db
      .collection<ReadingDoc>("readings")
      .find({ nodeId: { $in: ids }, ts: { $gte: new Date(Date.now() - days * 24 * 3600 * 1000) } }, { sort: { ts: 1 }, limit: MAX_ROWS });
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode("timestamp_utc,node_id,sensor,gpio,adc_raw,adc_pin_mv,quality,upload_hash\n"));
        for await (const row of cursor) {
          controller.enqueue(encoder.encode(`${row.ts.toISOString()},${row.nodeId},${row.sensor},${row.gpio},${row.adcRaw},${row.adcPinMv},${row.flag},${row.uploadHash}\n`));
        }
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="roint-${address.slice(0, 8).toLowerCase()}-${days}d.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Export failed.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
