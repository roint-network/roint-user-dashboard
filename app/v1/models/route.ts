import { listModels } from "@/app/lib/models";
import { networkDb } from "@/app/lib/network-db";
import { fail, ok, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** Published AI modules with their model cards. */
export async function GET() {
  try {
    return ok(await listModels(await networkDb()), undefined, 60);
  } catch {
    return fail(503, "The network database is unavailable.");
  }
}
