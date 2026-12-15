import { GET as dataset } from "@/app/api/network/datasets/[day]/route";
import { DATA_LICENCE, datasetParquet, sha256Hex } from "@/app/lib/datasets";
import { networkDb, type DatasetDoc } from "@/app/lib/network-db";
import { fail, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

const LICENCE_LINK = `<${DATA_LICENCE.url}>; rel="license"`;

/**
 * One published day. ?format=csv (default): the exact file whose SHA-256 is on-chain.
 * ?format=parquet: the same rows, typed, plus simulated / city / country_code.
 */
export async function GET(request: Request, context: { params: Promise<{ day: string }> }) {
  const { day } = await context.params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail(400, "day must be YYYY-MM-DD.");
  const format = new URL(request.url).searchParams.get("format") ?? "csv";
  if (format !== "csv" && format !== "parquet") return fail(400, "format must be csv or parquet.");
  if (format === "parquet") {
    try {
      const db = await networkDb();
      const doc = await db.collection<DatasetDoc>("datasets").findOne({ _id: day });
      if (!doc) return fail(404, "No dataset for that day.");
      const bytes = await datasetParquet(db, doc);
      return new Response(bytes, {
        headers: {
          "Content-Type": "application/vnd.apache.parquet",
          "Content-Disposition": `attachment; filename="roint-${day}.parquet"`,
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=86400, immutable",
          "X-ROInt-SHA256": sha256Hex(bytes),
          "X-ROInt-CSV-SHA256": doc.sha256,
          Link: LICENCE_LINK,
        },
      });
    } catch {
      return fail(503, "The dataset is unavailable.");
    }
  }
  const response = await dataset(request, { params: Promise.resolve({ day }) });
  if (response.status === 404) return fail(404, "No dataset for that day.");
  if (!response.ok) return fail(503, "The dataset is unavailable.");
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Link", LICENCE_LINK);
  return new Response(response.body, { status: 200, headers });
}
