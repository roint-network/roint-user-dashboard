import { findModule } from "@/app/lib/models";
import { networkDb } from "@/app/lib/network-db";
import { getSettings } from "@/app/lib/settings-server";
import { fail, ok, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** Runs an AI module. Each module's model card lists its inputs. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const aiModule = findModule(id);
  if (!aiModule) return fail(404, "No such model.");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Body must be JSON (see the model card's inputs).");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "Body must be a JSON object.");
  try {
    const settings = await getSettings();
    const result = await aiModule.predict(await networkDb(), body as Record<string, unknown>, { minExamples: settings.aiMinExamples });
    return result.ok ? ok(result.data, undefined, 0) : fail(result.status, result.message);
  } catch {
    return fail(503, "The model is unavailable.");
  }
}
