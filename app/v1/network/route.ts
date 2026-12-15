import { GET as stats } from "@/app/api/network/stats/route";
import type { NetworkStats } from "@/app/api/network/stats/route";
import { internal, ok, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

export async function GET() {
  const { status, body } = await internal<NetworkStats & { error?: string }>(stats, "/api/network/stats");
  if (status !== 200) return relay(status, body);
  const uploads24h = body.hourly.reduce((sum, row) => sum + row.uploads, 0);
  return ok({
    nodes: body.nodes,
    online: body.online,
    simulatedNodes: body.simulatedNodes,
    countries: body.countries.length,
    contributors: body.contributors,
    uploads24h,
    validUploads24h: body.validUploads24h,
    events24h: body.events24h,
    commitments: body.anchors.total,
    checkedAt: body.checkedAt,
  });
}
