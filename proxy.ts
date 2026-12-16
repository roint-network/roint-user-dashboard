import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, isTranslatedPath, LOCALE_COOKIE, preferredLocale } from "@/app/i18n/config";
import { consume, findApiKey, isApiKeyFormat, type ApiTier } from "@/app/lib/api-keys";
import { clientIp } from "@/app/lib/geo";
import { APP_HOST, APP_URL, appHostPath, isAppPath } from "@/app/lib/hosts";
import { networkDb } from "@/app/lib/network-db";
import { getSettings } from "@/app/lib/settings-server";
import { SITE_URL } from "@/app/lib/site-metadata";
import { isHiddenFromSearch } from "@/app/lib/seo-paths";

// The contributor app lives at app.roint.network/<section>: "/" → the "/app" route, "/nodes" →
// "/app/nodes" (see app/lib/hosts.ts). With NEXT_PUBLIC_APP_URL set, every other address of an
// app page redirects there for good (roint.network/app/nodes and app.roint.network/app/nodes →
// app.roint.network/nodes, so old links and printed QR stickers keep working), and a public page
// asked for on the app host goes to the main site. Locally the app is at /app on one host.
const APP_SECTIONS = new Set(["", "nodes", "add", "rewards", "tasks", "activity", "settings", "samples", "api"]);
const isAppSection = (section: string) => APP_SECTIONS.has(section) || /^(verify|transfer)\/[0-9a-f]{16}$/.test(section);
/** Marks the proxy's own rewrite of an app section to /app/…, which is served, never redirected. */
const APP_REWRITE = "x-roint-app-rewrite";

function apiError(status: 401 | 429 | 503, code: string, message: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", ...headers } });
}

/**
 * The ROInt Open API gate: an X-API-Key (or "Authorization: Bearer") selects the key's tier,
 * otherwise the caller's IP gets the anonymous tier. Every response carries X-RateLimit-*
 * headers; over the limit → 429 with Retry-After; an unknown or revoked key → 401.
 */
async function gateApi(request: NextRequest) {
  if (request.method === "OPTIONS") return NextResponse.next();
  const header = request.headers.get("x-api-key") ?? request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null;
  try {
    const db = await networkDb();
    let subject: string;
    let tier: ApiTier;
    if (header) {
      const key = isApiKeyFormat(header) ? await findApiKey(db, header) : null;
      if (!key) return apiError(401, "unauthorized", "Unknown or revoked API key. Create one at /app/api, or call without a key at the anonymous limit.");
      subject = `key:${key._id}`;
      tier = key.tier;
    } else {
      subject = `ip:${clientIp(request) ?? "unknown"}`;
      tier = "anonymous";
    }
    const rate = await consume(db, subject, tier);
    const headers = {
      "X-RateLimit-Limit": String(rate.limit),
      "X-RateLimit-Remaining": String(rate.remaining),
      "X-RateLimit-Reset": String(rate.resetSeconds),
      "X-ROInt-Tier": tier,
    };
    if (!rate.allowed) {
      return apiError(429, "rate_limited", `Rate limit reached (${rate.limit} requests per ${rate.window} for the ${tier} tier). ${tier === "anonymous" ? "A free API key raises it: /app/api." : "Try again after Retry-After seconds."}`, { ...headers, "Retry-After": String(rate.resetSeconds) });
    }
    const response = NextResponse.next();
    for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    return response;
  } catch (error) {
    // Never take the API down because the limiter's store is unreachable: serve, unmetered.
    console.error("API gate failed; serving without limits.", error);
    return NextResponse.next();
  }
}

/** Paths that aren't part of the localized site. */
const NOT_SITE = /^\/(app|sticker|api|v1|_next|opengraph-image)(\/|$)/;
/**
 * Marks the proxy's own rewrite to /en/…. Next can run the proxy again on a rewritten request
 * (it does when the server is bound to a specific host, e.g. `next start -H 127.0.0.1`): the
 * marked one is served, not redirected back to the unprefixed URL, which would loop. Anyone
 * setting it by hand only gets the /en/… page itself.
 */
const LOCALE_REWRITE = "x-roint-locale-rewrite";
/** Search engines and link previews: always the page they asked for. */
const CRAWLER = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|headless/i;

/**
 * Languages: English has no prefix (/explorer is served from /en/explorer internally), /en/… is
 * redirected to its unprefixed address, and /ko/… etc. are served as they are. A visitor who picked
 * a language in the switcher (cookie) is sent to it from unprefixed URLs. A first-time visitor whose
 * browser asks for a supported language (Accept-Language) is sent to that version of a translated
 * page; English is the default. Crawlers are never redirected, so every URL stays indexable, and
 * each page declares its other languages with hreflang.
 */
function routeLocale(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (NOT_SITE.test(pathname)) return NextResponse.next();
  const first = pathname.split("/")[1];
  if (first === DEFAULT_LOCALE) {
    if (request.headers.get(LOCALE_REWRITE) === "1") return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }
  if (isLocale(first)) return NextResponse.next();
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  const detected = !chosen && request.method === "GET" && isTranslatedPath(pathname) && !CRAWLER.test(request.headers.get("user-agent") ?? "")
    ? preferredLocale(request.headers.get("accept-language"))
    : null;
  if (detected && detected !== DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/${detected}` : `/${detected}${pathname}`;
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vary", "Accept-Language, Cookie");
    return response;
  }
  if (request.method === "GET" && isLocale(chosen) && chosen !== DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? `/${chosen}` : `/${chosen}${pathname}`;
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${pathname}`;
  const headers = new Headers(request.headers);
  headers.set(LOCALE_REWRITE, "1");
  return NextResponse.rewrite(url, { request: { headers } });
}

/**
 * Search engines are kept out until the admin console turns indexing on (Settings → SEO). The
 * header covers every page; robots.txt and the sitemap follow the same setting. Unreadable
 * settings mean "off", so a database problem can never open the site to indexing by accident.
 */
async function withSeo(response: NextResponse, path: string) {
  const { seo } = await getSettings();
  // A page hidden in Settings → SEO gets noindex too, not just a robots.txt line, so it leaves results.
  if (!seo.indexing || isHiddenFromSearch(path, seo.disallow)) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/** The app host: app sections are served at its root; anything else belongs to the main site. */
function routeAppHost(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (request.headers.get(APP_REWRITE) === "1") return NextResponse.next();
  if (APP_URL && isAppPath(pathname)) return NextResponse.redirect(new URL(`${appHostPath(pathname)}${search}`, APP_URL), 308);
  const section = pathname.replace(/^\/|\/$/g, "");
  if (isAppSection(section)) {
    const url = request.nextUrl.clone();
    url.pathname = section ? `/app/${section}` : "/app";
    const headers = new Headers(request.headers);
    headers.set(APP_REWRITE, "1");
    const response = NextResponse.rewrite(url, { request: { headers } });
    // Per-wallet tool, not content (robots.txt on this host disallows everything too).
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if (APP_URL) return NextResponse.redirect(new URL(`${pathname}${search}`, SITE_URL), 308);
  return withSeo(routeLocale(request), pathname);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // The site has no Server Actions: a request naming one is a scanner probing for them.
  if (request.headers.has("next-action")) return new NextResponse(null, { status: 404 });
  if (pathname === "/v1" || pathname.startsWith("/v1/")) return gateApi(request);
  const host = request.headers.get("host") ?? "";
  if (APP_HOST ? host === APP_HOST : host.startsWith("app.")) return routeAppHost(request);
  if (APP_URL && isAppPath(pathname)) return NextResponse.redirect(new URL(`${appHostPath(pathname)}${search}`, APP_URL), 308);
  return withSeo(routeLocale(request), pathname);
}

export const config = {
  // /v1 (including /v1/openapi.json) goes through the API gate; static files and /api/… don't. The
  // bare /api is the app's API keys page on the app host, so it goes through.
  // The blog feed has a file extension but is a localized page route.
  matcher: ["/v1", "/v1/:path*", "/api", "/((?!api/|v1|_next|.*\\.).*)", "/blog/rss.xml", "/:locale/blog/rss.xml"],
};
