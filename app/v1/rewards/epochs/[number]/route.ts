import { GET as epochDetail } from "@/app/api/rewards/epochs/[number]/route";
import { fail, internal, ok, preflight, relay } from "@/app/lib/v1";
import { epoch } from "../route";

export const OPTIONS = preflight;

/** One reward root with every (account, cumulative) entry, to rebuild the Merkle tree. */
export async function GET(_request: Request, context: { params: Promise<{ number: string }> }) {
  const { number } = await context.params;
  if (!/^[1-9]\d{0,8}$/.test(number)) return fail(400, "number must be a positive integer.");
  const { status, body } = await internal<Parameters<typeof epoch>[0] & { entries: { account: string; cumulative: string }[]; error?: string }, { number: string }>(epochDetail, `/api/rewards/epochs/${number}`, { number });
  if (status !== 200) return relay(status, body);
  const wallets = body.entries.length;
  return ok({ ...epoch({ ...body, wallets }), entries: body.entries }, undefined, 300);
}
