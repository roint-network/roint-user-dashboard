import { findModule } from "@/app/lib/models";
import { networkDb } from "@/app/lib/network-db";
import { fail, ok, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const aiModule = findModule(id);
    return aiModule ? ok(await aiModule.card(await networkDb()), undefined, 60) : fail(404, "No such model.");
  } catch {
    return fail(503, "The network database is unavailable.");
  }
}
