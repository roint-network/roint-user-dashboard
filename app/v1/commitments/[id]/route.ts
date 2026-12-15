import { GET as anchor } from "@/app/api/network/anchors/[id]/route";
import type { LiveAnchor } from "@/app/lib/live";
import { fail, internal, ok, preflight, relay } from "@/app/lib/v1";
import { commitment } from "../route";

export const OPTIONS = preflight;

/** One commitment, with a live check of its transaction against the chain. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f]{24}$/.test(id)) return fail(400, "A commitment ID is 24 hex characters.");
  const { status, body } = await internal<{ anchor: LiveAnchor; onChain: unknown; error?: string }, { id: string }>(anchor, `/api/network/anchors/${id}`, { id });
  if (status !== 200) return relay(status, body);
  return ok({ ...commitment(body.anchor), onChain: body.onChain ?? null }, undefined, 0);
}
