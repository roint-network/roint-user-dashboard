import type { NextConfig } from "next";
import { DEFAULT_LOCALE, LOCALE_CODES } from "./app/i18n/config";

/** Matches a language prefix other than English, e.g. "ne" in /ne/docs. */
const LOCALE = `:locale(${LOCALE_CODES.filter((code) => code !== DEFAULT_LOCALE).join("|")})`;

// Security headers on every response. The contributor app needs the camera (photo verification)
// and Web Serial (flashing a node over USB) on its own origin; everything else is off. HSTS is
// safe: every roint.network host is HTTPS-only.
const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), serial=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  experimental: {
    agentUpgrade: "security",
    // Two root layouts (the localized site and the contributor app) need a global 404.
    globalNotFound: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // The testnet dashboard and explorer were merged into one page.
      { source: "/dashboard", destination: "/explorer", permanent: true },
      // The Wi-Fi and sensor bench tests are now steps of the single join flow.
      { source: "/node-setup", destination: "/app/add", permanent: false },
      { source: "/node-setup/sensors", destination: "/app/add", permanent: false },
      // Joining and the owner's profile moved into the contributor app.
      { source: "/join", destination: "/app/add", permanent: false },
      { source: "/profile", destination: "/app", permanent: false },
      // One leaderboard: the public one.
      { source: "/app/ranks", destination: "/leaderboard", permanent: false },
      // One docs entry point: the Get started guide covers the overview and the full setup path.
      { source: "/docs", destination: "/docs/quickstart", permanent: false },
      { source: `/${LOCALE}/docs`, destination: "/:locale/docs/quickstart", permanent: false },
      { source: "/docs/introduction", destination: "/docs/quickstart", permanent: true },
      // Hindi and Nepali were retired: their addresses fall back to English.
      { source: "/:old(ne|hi)", destination: "/", permanent: false },
      { source: "/:old(ne|hi)/:path*", destination: "/:path*", permanent: false },
      // The research PDFs are being re-issued under the new project name; old links land on the page.
      { source: "/whitepaper/roint-olfactory-research-plan.pdf", destination: "/whitepaper", permanent: false },
      { source: "/whitepaper/roint-chain-research-proposal-v0.1.pdf", destination: "/whitepaper", permanent: false },
      // The AI research page is now ROInt Intelligence.
      { source: "/ai", destination: "/intelligence", permanent: true },
      { source: `/${LOCALE}/ai`, destination: "/:locale/intelligence", permanent: true },
      // The simulated ecosystem demo was removed; the site shows real data only.
      { source: "/network-preview", destination: "/#how-it-works", permanent: true },
    ];
  },
};

export default nextConfig;
