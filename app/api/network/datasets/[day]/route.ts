import { connection } from "next/server";
import { streamDataset } from "@/app/lib/anchor";
import { networkDb, type DatasetDoc } from "@/app/lib/network-db";

/**
 * One day's open dataset as CSV, byte-identical to the file whose SHA-256 was committed
 * on-chain: `sha256sum` of the download must equal X-ROInt-SHA256 and the on-chain value.
 */
export async function GET(_request: Request, context: { params: Promise<{ day: string }> }) {
  await connection();
  const { day } = await context.params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return Response.json({ error: "Use a date like 2026-10-30." }, { status: 400 });
  try {
    const db = await networkDb();
    const dataset = await db.collection<DatasetDoc>("datasets").findOne({ _id: day });
    if (!dataset) return Response.json({ error: "No published dataset for that day yet. Days are published after they end (UTC)." }, { status: 404 });
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          await streamDataset(db, day, (line) => controller.enqueue(encoder.encode(line)), dataset.createdAt);
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="roint-${day}.csv"`,
        "Content-Length": String(dataset.bytes),
        "X-ROInt-SHA256": dataset.sha256,
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch (error) {
    console.error("Dataset download failed.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
