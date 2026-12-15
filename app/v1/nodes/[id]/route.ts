import { GET as node } from "@/app/api/nodes/[id]/route";
import { isHex } from "@/app/lib/node-crypto";
import { fail, internal, ok, place, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

type Internal = {
  id: string; name: string; avatar: string; verified: boolean; simulated: boolean; owner: string; city: string | null; country: string | null; countryCode: string | null;
  sensors: { sensor: string }[]; online: boolean; lastSeenAt: string | null; validUploads: number; firmware: string; purpose: string; createdAt: string;
  onChain: { registry: string; status: string; txHash: string | null } | null; error?: string;
};

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return fail(400, "A node ID is 16 hex characters.");
  const { status, body } = await internal<Internal, { id: string }>(node, `/api/nodes/${id}`, { id });
  if (status !== 200) return relay(status, body);
  return ok({
    id: body.id,
    name: body.name,
    avatar: body.avatar,
    verified: body.verified,
    simulated: body.simulated,
    owner: body.owner,
    place: place(body),
    sensors: body.sensors.map((item) => item.sensor),
    online: body.online,
    lastSeenAt: body.lastSeenAt,
    validUploads: body.validUploads,
    firmware: body.firmware,
    purpose: body.purpose,
    joinedAt: body.createdAt,
    onChain: body.onChain ? { registry: body.onChain.registry, status: body.onChain.status, txHash: body.onChain.txHash } : null,
  });
}
