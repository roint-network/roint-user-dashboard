import { GET as anchors } from "@/app/api/network/anchors/route";
import type { LiveAnchor } from "@/app/lib/live";
import { commitmentStatus, fail, internal, ok, pageInfo, paging, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

const STATUS: Record<string, string> = { confirmed: "confirmed", sent: "sent", queued: "queued" };

export function commitment(anchor: LiveAnchor) {
  return {
    id: anchor.id,
    kind: anchor.kind === "dataset" || anchor.kind === "model" ? anchor.kind : "uploads",
    model: anchor.model ?? null,
    root: anchor.root,
    uploads: anchor.uploads,
    dataset: anchor.dataset ?? null,
    status: commitmentStatus(anchor.status),
    txHash: anchor.txHash,
    blockNumber: anchor.blockNumber,
    chainId: anchor.chainId ?? null,
    firstTs: anchor.firstTs,
    lastTs: anchor.lastTs,
    createdAt: anchor.createdAt,
  };
}

/** Merkle roots of upload batches and daily dataset hashes committed on-chain, newest first. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const paged = paging(params);
  if (typeof paged === "string") return fail(400, paged);
  const kind = params.get("kind");
  const status = params.get("status");
  if (kind && kind !== "uploads" && kind !== "dataset" && kind !== "model") return fail(400, "kind must be uploads, dataset, or model.");
  if (status && !STATUS[status]) return fail(400, "status must be confirmed, sent, or queued.");
  const query = new URLSearchParams({ page: String(paged.page), limit: String(paged.limit), ...(kind ? { kind } : {}), ...(status ? { status } : {}) });
  const result = await internal<{ anchors: LiveAnchor[]; matching: number; error?: string }>(anchors, `/api/network/anchors?${query}`);
  if (result.status !== 200) return relay(result.status, result.body);
  return ok(result.body.anchors.map(commitment), pageInfo(paged.page, paged.limit, result.body.matching));
}
