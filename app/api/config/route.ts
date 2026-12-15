import { publicConfig } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

/** Public network config: active chain, joining/maintenance state, reward rate, announcement. */
export async function GET() {
  return Response.json(publicConfig(await getSettings()), { headers: { "Cache-Control": "no-store" } });
}
