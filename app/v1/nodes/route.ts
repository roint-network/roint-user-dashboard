import { GET as stats, type NetworkStats } from "@/app/api/network/stats/route";
import { fail, internal, ok, pageInfo, paging, place, preflight, relay } from "@/app/lib/v1";

export const OPTIONS = preflight;

/** Nodes, most recently seen first; filters: origin, country, sensor, online. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const paged = paging(params);
  if (typeof paged === "string") return fail(400, paged);
  const origin = params.get("origin") ?? "all";
  const country = params.get("country");
  const sensor = params.get("sensor");
  const online = params.get("online");
  if (!["all", "real", "simulated"].includes(origin)) return fail(400, "origin must be real, simulated, or all.");
  if (country && !/^[A-Z]{2}$/.test(country)) return fail(400, "country must be an ISO 3166-1 alpha-2 code.");
  if (sensor && sensor !== "MQ-135" && sensor !== "MQ-3") return fail(400, "sensor must be MQ-135 or MQ-3.");
  if (online && online !== "true" && online !== "false") return fail(400, "online must be true or false.");
  const { status, body } = await internal<NetworkStats & { error?: string }>(stats, "/api/network/stats");
  if (status !== 200) return relay(status, body);
  const nodes = body.nodeList.filter(
    (node) =>
      (origin === "all" || (origin === "simulated") === node.simulated) &&
      (!country || node.countryCode === country) &&
      (!sensor || node.sensors.includes(sensor)) &&
      (!online || String(node.online) === online),
  );
  const rows = nodes.slice((paged.page - 1) * paged.limit, paged.page * paged.limit).map((node) => ({
    id: node.id,
    name: node.name,
    avatar: node.avatar,
    verified: node.verified,
    simulated: node.simulated,
    owner: node.owner,
    place: place(node),
    sensors: node.sensors,
    online: node.online,
    lastSeenAt: node.lastSeenAt,
    validUploads: node.validUploads,
  }));
  return ok(rows, pageInfo(paged.page, paged.limit, nodes.length));
}
