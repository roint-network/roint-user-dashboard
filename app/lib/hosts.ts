// Where pages live. In production the public site and the contributor app have their own hosts:
// roint.network/<page> and app.roint.network/<section> (the app's "/app/<section>" routes are
// served there at "/<section>"). Locally, and wherever NEXT_PUBLIC_APP_URL isn't set, everything
// stays on one host under /app. The proxy redirects every other form to these addresses.

import { SITE_URL } from "./site-metadata.ts";

/** The contributor app's own origin, e.g. "https://app.roint.network"; "" when it has none. */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "");
export const APP_HOST = APP_URL ? new URL(APP_URL).host : "";
export const SITE_HOST = new URL(SITE_URL).host;

/** "/app", "/app/nodes", "/app/verify/<id>?x=1" … */
export const isAppPath = (path: string) => /^\/app(?=$|[/?#])/.test(path);

/** "/app/nodes?x=1" → "/nodes?x=1": the path an app page has on the app host. */
export const appHostPath = (path: string) => path.replace(/^\/app(?=$|[/?#])/, "") || "/";

/** Where an app page lives: "/app/nodes" → "https://app.roint.network/nodes" (or "/app/nodes" locally). */
export function appHref(path: string): string {
  if (!APP_URL || !isAppPath(path)) return path;
  const rest = appHostPath(path);
  return `${APP_URL}${rest.startsWith("/") ? rest : `/${rest}`}`;
}

/** Where a public page lives when linked from the app host: "/explorer" → "https://roint.network/explorer". */
export function siteHref(path: string): string {
  if (!APP_URL || !path.startsWith("/") || path.startsWith("//") || isAppPath(path)) return path;
  return `${SITE_URL.replace(/\/+$/, "")}${path}`;
}

/** A full URL on the host the path lives on, for QR codes and share links: absoluteUrl("/nodes/ab…", location.origin). */
export function absoluteUrl(path: string, origin: string): string {
  return new URL(isAppPath(path) ? appHref(path) : siteHref(path), origin).href;
}

/** router.push across hosts: a page on the other host is a full navigation. */
export function goTo(router: { push: (href: string) => void }, path: string): void {
  // Same-site paths only: browsers read "/\\host" like "//host", and control characters are stripped.
  if (!/^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(path)) return;
  const href = isAppPath(path) ? appHref(path) : siteHref(path);
  if (/^https?:\/\//.test(href) && typeof window !== "undefined" && new URL(href).origin !== window.location.origin) window.location.assign(href);
  else router.push(href);
}
