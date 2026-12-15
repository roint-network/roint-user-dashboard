import "server-only";

// Helpers for the public ROInt Open API (/v1). The contract is roint-network-core's OpenAPI
// spec (copied to app/lib/openapi-v1.json): one envelope, stable fields, open CORS. Most /v1
// routes adapt the app's internal handlers, so there is one implementation of each query.

import { formatUnits18 } from "./format.ts";

export const API_VERSION = "1.3.1";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
  "Access-Control-Max-Age": "86400",
};

export type PageInfo = { number: number; size: number; total: number; pages: number };

/** `{ data }` or `{ data, page }`, CORS-enabled. Lists are cacheable for a few seconds. */
export function ok(data: unknown, page?: PageInfo, cacheSeconds = 5) {
  return Response.json(page ? { data, page } : { data }, {
    headers: { ...CORS, "Cache-Control": cacheSeconds ? `public, max-age=${cacheSeconds}` : "no-store", "X-ROInt-API-Version": API_VERSION },
  });
}

const CODES = { 400: "bad_request", 404: "not_found", 429: "rate_limited", 503: "unavailable" } as const;

export function fail(status: keyof typeof CODES, message: string) {
  return Response.json({ error: { code: CODES[status], message } }, { status, headers: { ...CORS, "Cache-Control": "no-store", "X-ROInt-API-Version": API_VERSION } });
}

export function preflight() {
  return new Response(null, { status: 204, headers: CORS });
}

/** ?page and ?limit, validated; `max` caps the page size. */
export function paging(params: URLSearchParams, max = 100, fallback = 25): { page: number; limit: number } | string {
  const page = params.has("page") ? Number(params.get("page")) : 1;
  const limit = params.has("limit") ? Number(params.get("limit")) : fallback;
  if (!Number.isInteger(page) || page < 1) return "page must be a positive integer.";
  if (!Number.isInteger(limit) || limit < 1 || limit > max) return `limit must be between 1 and ${max}.`;
  return { page, limit };
}

export function pageInfo(page: number, size: number, total: number): PageInfo {
  return { number: page, size, total, pages: Math.max(1, Math.ceil(total / size)) };
}

/** Wei (18 decimals) as a decimal string and a human tROINT string. */
export function amount(wei: bigint | string | number) {
  const value = BigInt(wei);
  return { wei: value.toString(), tROINT: formatUnits18(value) };
}

/** Off-chain reward units (micro-tROINT) as an Amount. */
export function unitsAmount(units: number) {
  return amount(BigInt(Math.floor(units)) * BigInt(10) ** BigInt(12));
}

export function place(item: { city?: string | null; country?: string | null; countryCode?: string | null }) {
  return { city: item.city ?? null, country: item.country ?? null, countryCode: item.countryCode ?? null };
}

/** Calls an internal route handler with a URL and returns its status and JSON. */
export async function internal<T = Record<string, unknown>, P = Record<string, string>>(
  handler: (request: Request, context: { params: Promise<P> }) => Promise<Response>,
  url: string,
  params: P = {} as P,
): Promise<{ status: number; body: T }> {
  const response = await handler(new Request(new URL(url, "http://internal")), { params: Promise.resolve(params) });
  return { status: response.status, body: (await response.json()) as T };
}

/** Maps an internal error status to the public envelope. */
export function relay(status: number, body: { error?: unknown }) {
  const message = typeof body.error === "string" ? body.error : "Request failed.";
  if (status === 404) return fail(404, message);
  if (status >= 500) return fail(503, message);
  return fail(400, message);
}

/** Commitment status in public words. */
export function commitmentStatus(status: string): "confirmed" | "sent" | "queued" {
  return status === "confirmed" ? "confirmed" : status === "submitted" ? "sent" : "queued";
}
