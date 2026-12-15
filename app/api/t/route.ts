import { networkDb } from "@/app/lib/network-db";
import { clientIp } from "@/app/lib/geo";

// Daily traffic totals for the admin Growth page (app/lib/track.ts sends them). Nothing about the
// visitor is stored: the IP is only used in memory to slow down floods, and is never written.

const EVENTS = new Set(["wallet_connected", "node_claimed", "node_live"]);
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios/i;
const PER_MINUTE = 60;
const recent = new Map<string, { count: number; until: number }>();

function limited(ip: string | null): boolean {
  if (!ip) return false;
  const now = Date.now();
  if (recent.size > 5000) for (const [key, value] of recent) if (value.until < now) recent.delete(key);
  const entry = recent.get(ip);
  if (!entry || entry.until < now) {
    recent.set(ip, { count: 1, until: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > PER_MINUTE;
}

const clean = (value: unknown, max = 80) => (typeof value === "string" ? value.trim().toLowerCase().slice(0, max).replace(/[^\w\-./:@ ]/g, "") : "");

/** Groups pages that differ only by an ID, so the table shows "/nodes/:id" once. */
function pathKey(path: string): string {
  const bare = path.replace(/\/+$/, "") || "/";
  return bare
    .replace(/^\/nodes\/[^/]+/, "/nodes/:id")
    .replace(/^\/profile\/[^/]+/, "/profile/:address")
    .replace(/^\/explorer\/(uploads|batches|commitments)\/[^/]+/, "/explorer/$1/:id")
    .replace(/^\/app\/(verify|transfer)\/[^/]+/, "/app/$1/:id")
    .slice(0, 120);
}

function referrerHost(referrer: string): string {
  try {
    if (!referrer) return "";
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    // roint.network → app.roint.network is a visit moving between our own sites, not a source.
    return host === "roint.network" || host.endsWith(".roint.network") || host === "localhost" ? "internal" : host;
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  if (BOT.test(request.headers.get("user-agent") ?? "") || limited(clientIp(request))) return new Response(null, { status: 204 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.path !== "string" || !body.path.startsWith("/")) return new Response(null, { status: 204 });

  const event = typeof body.event === "string" && EVENTS.has(body.event) ? body.event : null;
  const campaign = clean(body.campaign);
  const source = clean(body.source) || referrerHost(String(body.referrer ?? "")) || "direct";
  const day = new Date().toISOString().slice(0, 10);
  const keys: [string, string][] = event
    ? [["event", event], ...(campaign ? ([["campaign-event", `${campaign}|${event}`]] as [string, string][]) : [])]
    : [["views", "all"], ["path", pathKey(body.path)], ["source", source], ...(campaign ? ([["campaign", campaign]] as [string, string][]) : [])];

  try {
    const traffic = (await networkDb()).collection<{ _id: string; day: string; dim: string; key: string; n: number }>("traffic_daily");
    await traffic.bulkWrite(keys.map(([dim, key]) => ({
      updateOne: { filter: { _id: `${day}|${dim}|${key}` }, update: { $setOnInsert: { day, dim, key }, $inc: { n: 1 } }, upsert: true },
    })), { ordered: false });
  } catch {
    // A missed count is fine; a failed page is not.
  }
  return new Response(null, { status: 204 });
}
