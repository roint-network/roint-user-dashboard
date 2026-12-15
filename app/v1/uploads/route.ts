import { GET as uploads } from "@/app/api/network/uploads/route";
import type { LiveUpload } from "@/app/lib/live";
import { isHex } from "@/app/lib/node-crypto";
import { fail, internal, ok, pageInfo, paging, place, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** Signed uploads, newest first; filters: node, quality, origin. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const paged = paging(params);
  if (typeof paged === "string") return fail(400, paged);
  const node = params.get("node");
  const quality = params.get("quality");
  const origin = params.get("origin") ?? "all";
  if (node && !isHex(node, 16)) return fail(400, "node must be a 16-hex node ID.");
  if (quality && quality !== "valid" && quality !== "flagged") return fail(400, "quality must be valid or flagged.");
  if (!["all", "real", "simulated"].includes(origin)) return fail(400, "origin must be real, simulated, or all.");
  const query = new URLSearchParams({ page: String(paged.page), limit: String(paged.limit), ...(node ? { node } : {}), ...(quality ? { quality } : {}), ...(origin !== "all" ? { origin } : {}) });
  const { status, body } = await internal<{ uploads: LiveUpload[]; total: number; error?: string }>(uploads, `/api/network/uploads?${query}`);
  if (status !== 200) return relay(status, body);
  return ok(
    body.uploads.map((upload) => ({
      hash: upload.hash,
      ts: upload.ts,
      node: upload.nodeId,
      place: place(upload),
      readings: upload.readings.map((reading) => ({ sensor: reading.sensor, gpio: reading.gpio, raw: reading.adcRaw })),
      valid: upload.valid,
      flags: upload.flags,
      sealed: upload.sealed,
      simulated: upload.nodeSimulated,
    })),
    pageInfo(paged.page, paged.limit, body.total),
  );
}
