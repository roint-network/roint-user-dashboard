import { GET as session } from "@/app/api/sessions/[id]/route";
import type { PublicSession } from "@/app/components/samples/SessionViews";
import { networkDb, type NodeDoc } from "@/app/lib/network-db";
import { fail, internal, ok, place, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** One sample session: protocol, signed recording, and every gate result. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f]{24}$/.test(id)) return fail(400, "A session ID is 24 hex characters.");
  const { status, body } = await internal<{ session: PublicSession & { channels?: unknown[]; dataHash?: string | null; city: string | null; country: string | null; countryCode: string | null }; error?: string }, { id: string }>(session, `/api/sessions/${id}`, { id });
  if (status !== 200) return relay(status, body);
  const item = body.session;
  const node = await (await networkDb()).collection<NodeDoc>("nodes").findOne({ _id: item.nodeId }, { projection: { simulated: 1 } }).catch(() => null);
  return ok(
    {
      id: item.id,
      node: item.nodeId,
      kind: item.kind,
      label: item.label,
      labelName: item.labelName,
      variant: item.variant,
      status: item.status,
      createdAt: item.createdAt,
      place: place(item),
      simulated: Boolean(node?.simulated),
      protocol: item.protocol,
      result: item.result ?? null,
      channels: item.channels ?? [],
      dataHash: item.dataHash ?? null,
    },
    undefined,
    item.status === "waiting" || item.status === "running" ? 0 : 60,
  );
}
