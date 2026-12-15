import { GET as upload } from "@/app/api/network/uploads/[hash]/route";
import { isHex } from "@/app/lib/node-crypto";
import { fail, internal, ok, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

type Internal = {
  hash: string; ts: string; nodeId: string; firmware: string | null; valid: boolean;
  readings: { sensor: string; gpio: number; adcRaw: number; adcPinMv: number; flag: string }[];
  batch: { id: string; root: string; leafIndex: number; proof: unknown[]; proofValid: boolean; txHash: string | null } | null;
  error?: string;
};

/** One upload with its Merkle inclusion proof (once sealed). */
export async function GET(_request: Request, context: { params: Promise<{ hash: string }> }) {
  const { hash } = await context.params;
  if (!isHex(hash, 64)) return fail(400, "An upload hash is 64 hex characters.");
  const { status, body } = await internal<Internal, { hash: string }>(upload, `/api/network/uploads/${hash}`, { hash });
  if (status !== 200) return relay(status, body);
  return ok(
    {
      hash: body.hash,
      ts: body.ts,
      node: body.nodeId,
      firmware: body.firmware,
      valid: body.valid,
      readings: body.readings.map((reading) => ({ sensor: reading.sensor, gpio: reading.gpio, raw: reading.adcRaw, pinMv: reading.adcPinMv, flag: reading.flag })),
      proof: body.batch ? { commitment: body.batch.id, root: body.batch.root, index: body.batch.leafIndex, path: body.batch.proof, verified: body.batch.proofValid, txHash: body.batch.txHash } : null,
    },
    undefined,
    60,
  );
}
