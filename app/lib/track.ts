// First-party, cookieless traffic counts. The browser sends a path, the referring site, and the
// campaign it arrived from; the server only adds to daily totals (no IP, no visitor ID, nothing
// that follows a person). Browsers that send Do Not Track or Global Privacy Control are skipped.

const CAMPAIGN_KEY = "roint.campaign";

type Campaign = { source: string; medium: string; campaign: string };

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

/** The campaign this visit arrived from (utm_* on the landing URL), kept for the tab's session. */
function campaign(): Campaign | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("utm_campaign") || params.get("utm_source");
    if (fromUrl) {
      const value = { source: params.get("utm_source") ?? "", medium: params.get("utm_medium") ?? "", campaign: params.get("utm_campaign") ?? "" };
      window.sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(value));
      return value;
    }
    const stored = window.sessionStorage.getItem(CAMPAIGN_KEY);
    return stored ? (JSON.parse(stored) as Campaign) : null;
  } catch {
    return null;
  }
}

/** The route, not the browser path: on app.roint.network "/add" is the "/app/add" page. */
function route(): string {
  const path = window.location.pathname;
  return window.location.hostname.startsWith("app.") && !path.startsWith("/app") ? `/app${path === "/" ? "" : path}` : path;
}

function send(payload: Record<string, string>) {
  if (typeof window === "undefined" || optedOut()) return;
  const body = JSON.stringify({ ...payload, ...campaign() });
  try {
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/t", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => undefined);
    }
  } catch {
    // Counting must never break the page.
  }
}

/** One page view. The referrer is reduced to its host on the server. */
export function trackView() {
  const referrer = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : "";
  send({ path: route(), referrer });
}

/** A step in the contributor funnel, e.g. "wallet_connected", "node_claimed", "node_live". */
export function track(event: "wallet_connected" | "node_claimed" | "node_live") {
  send({ path: route(), event });
  // Also to Google Analytics, which only exists once the visitor accepted it (AnalyticsConsent).
  (window as Window & { gtag?: (...args: unknown[]) => void }).gtag?.("event", event);
}
