import { datasetCard } from "@/app/lib/datasets";
import { networkDb, type DatasetDoc } from "@/app/lib/network-db";
import { fail, ok, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** The data card of one published day: contents, columns, provenance, licence, limitations. */
export async function GET(request: Request, context: { params: Promise<{ day: string }> }) {
  const { day } = await context.params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail(400, "day must be YYYY-MM-DD.");
  try {
    const db = await networkDb();
    const doc = await db.collection<DatasetDoc>("datasets").findOne({ _id: day });
    if (!doc) return fail(404, "No dataset for that day.");
    return ok(await datasetCard(db, doc, new URL(request.url).origin), undefined, 3600);
  } catch {
    return fail(503, "The dataset is unavailable.");
  }
}
