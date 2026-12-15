import { API_VERSION, ok, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** The ROInt Open API index. */
export function GET() {
  return ok({ name: "ROInt Open API", version: API_VERSION, docs: "/developers", openapi: "/v1/openapi.json" }, undefined, 300);
}
