import spec from "@/app/lib/openapi-v1.json";
import { preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** The OpenAPI 3.1 contract of /v1 (source: roint-network-core/openapi/roint-v1.yaml). */
export function GET() {
  return Response.json(spec, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } });
}
