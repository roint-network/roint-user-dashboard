import "server-only";

import { isIP } from "node:net";

export type Geo = { country: string; countryCode: string; city: string; lat: number | null; lon: number | null };

const cache = new Map<string, { geo: Geo | null; at: number }>();
const CACHE_MS = 6 * 60 * 60 * 1000;

function isPrivateAddress(ip: string): boolean {
  const v4 = ip.replace(/^::ffff:/, "");
  return (
    v4 === "127.0.0.1" ||
    v4.startsWith("10.") ||
    v4.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(v4) ||
    v4.startsWith("169.254.") ||
    ip === "::1" ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("fe80")
  );
}

/** The caller's IP from proxy headers, or null if none is present. */
export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = forwarded || request.headers.get("x-real-ip") || "";
  return isIP(candidate) ? candidate : null;
}

/**
 * Country and city for an IP using GeoJS (https://www.geojs.io, free, no key).
 * Private or missing addresses (local development, same LAN as the server) resolve the
 * server's own public IP instead, which is the same network the node is on.
 * Only country and city are kept; the IP itself is never stored.
 */
export async function lookupGeo(ip: string | null): Promise<Geo | null> {
  const target = ip && !isPrivateAddress(ip) ? ip : "";
  const cached = cache.get(target);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.geo;

  let geo: Geo | null = null;
  try {
    const url = target
      ? `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(target)}.json`
      : "https://get.geojs.io/v1/ip/geo.json";
    const response = await fetch(url, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      if (typeof data.country === "string" && typeof data.country_code === "string") {
        const round = (value: unknown) => {
          const number = Number(value);
          return Number.isFinite(number) ? Math.round(number * 10) / 10 : null;
        };
        geo = {
          country: data.country,
          countryCode: data.country_code.toUpperCase(),
          city: typeof data.city === "string" ? data.city : "",
          // City-level only, rounded to ~11 km so a node's exact position is never stored.
          lat: round(data.latitude),
          lon: round(data.longitude),
        };
      }
    }
  } catch (error) {
    console.error("IP geolocation lookup failed.", error);
  }
  cache.set(target, { geo, at: Date.now() });
  return geo;
}
