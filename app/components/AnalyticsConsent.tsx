"use client";

import { useEffect, useState } from "react";
import Link from "@/app/i18n/Link";
import { useWallet } from "@/app/providers/Web3Providers";

// Google Analytics, only with consent. Nothing from Google loads until the visitor accepts; the
// choice is kept in this browser and can be changed from "Cookie settings" in the footer.
// Advertising features (signals, personalisation) stay off either way.

const KEY = "roint:consent";
const OPEN_EVENT = "roint:consent-open";
type Choice = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function readChoice(): Choice | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function saveChoice(choice: Choice) {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Private mode: the banner simply shows again next visit.
  }
}

function loadGoogleAnalytics(id: string) {
  if (window.gtag || document.getElementById("ga4")) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // gtag expects the arguments object itself.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  window.gtag("js", new Date());
  window.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement("script");
  script.id = "ga4";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

/** Removes Google Analytics cookies (_ga, _ga_*) on this host and its parent domain. */
function clearGoogleCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host.split(".").slice(-2).join(".")}`];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]!.trim();
    if (name === "_ga" || name.startsWith("_ga_")) {
      for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

export function AnalyticsConsent() {
  const { config } = useWallet();
  const id = config.gaMeasurementId;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    const choice = readChoice();
    if (choice === "granted") loadGoogleAnalytics(id);
    const timer = window.setTimeout(() => setOpen(choice === null), 0);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_EVENT, reopen);
    };
  }, [id]);

  if (!id || !open) return null;
  const decide = (choice: Choice) => {
    const before = readChoice();
    saveChoice(choice);
    setOpen(false);
    if (choice === "granted") loadGoogleAnalytics(id);
    else if (before === "granted") {
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
      clearGoogleCookies();
    }
  };
  return (
    <div className="consent" role="dialog" aria-label="Analytics cookies">
      <p>
        <b>Help us improve ROInt?</b> With your OK we use Google Analytics to see which pages help people join. No ads, no selling data.{" "}
        <Link href="/privacy#cookies">Details</Link>
      </p>
      <div className="consent__actions">
        <button type="button" className="button button--secondary button--small" onClick={() => decide("denied")}>No thanks</button>
        <button type="button" className="button button--primary button--small" onClick={() => decide("granted")}>Accept</button>
      </div>
    </div>
  );
}

/** "Cookie settings": reopens the banner. Shown only while Google Analytics is set up. */
export function ConsentSettingsLink({ className }: { className?: string }) {
  const { config } = useWallet();
  if (!config.gaMeasurementId) return null;
  return <button type="button" className={className ?? "consent-link"} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>Cookie settings</button>;
}
