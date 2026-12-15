import { GET as epochs } from "@/app/api/rewards/epochs/route";
import { amount, internal, ok, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

type Epoch = { number: number; root: string; total: string; wallets: number; dataHash: string; status: string; txHash: string | null; activatesAt: string | null };

export function epoch(item: Epoch) {
  return { number: item.number, root: item.root, total: amount(item.total), wallets: item.wallets, dataHash: item.dataHash, status: item.status, txHash: item.txHash, activatesAt: item.activatesAt };
}

/** Published reward roots, newest first. */
export async function GET() {
  const { status, body } = await internal<{ epochs: Epoch[]; error?: string }>(epochs, "/api/rewards/epochs");
  if (status !== 200) return relay(status, body);
  return ok(body.epochs.map(epoch), undefined, 30);
}
