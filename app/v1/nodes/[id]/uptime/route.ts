import { GET as uptime } from "@/app/api/nodes/[id]/uptime/route";
import { isHex } from "@/app/lib/node-crypto";
import { fail, internal, ok, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return fail(400, "A node ID is 16 hex characters.");
  const range = new URL(request.url).searchParams.get("range") ?? "24h";
  const { status, body } = await internal<Record<string, unknown> & { error?: string }, { id: string }>(uptime, `/api/nodes/${id}/uptime?range=${encodeURIComponent(range)}`, { id });
  if (status !== 200) return relay(status, body);
  return ok(body, undefined, 30);
}
