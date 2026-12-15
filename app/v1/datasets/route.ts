import { GET as datasets } from "@/app/api/network/datasets/route";
import type { LiveAnchor } from "@/app/lib/live";
import { internal, ok, preflight, relay } from "@/app/lib/v1";
import { commitment } from "../commitments/route";

export const OPTIONS = preflight;

type Internal = { datasets: { day: string; sha256: string; rows: number; bytes: number; ipfs: string | null; anchor: LiveAnchor | null }[]; error?: string };

/** One CSV per finished UTC day, its SHA-256, and the commitment that puts it on-chain. */
export async function GET() {
  const { status, body } = await internal<Internal>(datasets, "/api/network/datasets");
  if (status !== 200) return relay(status, body);
  return ok(
    body.datasets.map((item) => ({ day: item.day, sha256: item.sha256, rows: item.rows, bytes: item.bytes, download: `/v1/datasets/${item.day}`, parquet: `/v1/datasets/${item.day}?format=parquet`, card: `/v1/datasets/${item.day}/card`, ipfs: item.ipfs, commitment: item.anchor ? commitment(item.anchor) : null, licence: "CC BY 4.0" })),
    undefined,
    60,
  );
}
