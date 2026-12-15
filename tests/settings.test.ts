import assert from "node:assert/strict";
import test from "node:test";
import { activeChain, compareFirmware, DEFAULT_SETTINGS, normalizeSettings, publicConfig, spotlightReady } from "../app/lib/settings.ts";
import { classifyReading } from "../app/lib/quality.ts";
import { rewardFor } from "../app/lib/rewards.ts";

test("missing or malformed settings fall back to safe defaults", () => {
  assert.deepEqual(normalizeSettings(null), { ...DEFAULT_SETTINGS });
  const s = normalizeSettings({ network: "mainnet", rewardPerUpload: -5, warmupSeconds: "x", chains: { mainnet: { rpcUrl: "javascript:alert(1)" } } });
  assert.equal(s.network, "mainnet");
  assert.equal(s.rewardPerUpload, DEFAULT_SETTINGS.rewardPerUpload);
  assert.equal(s.warmupSeconds, DEFAULT_SETTINGS.warmupSeconds);
  assert.match(activeChain(s).rpcUrl, /^https:\/\//);
  assert.equal(activeChain(s).chainId, 3338);
});

test("firmware versions compare numerically", () => {
  assert.ok(compareFirmware("0.2.0-node", "0.2.1-node") < 0);
  assert.ok(compareFirmware("0.10.0-node", "0.9.9-node") > 0);
  assert.equal(compareFirmware("0.2.1-node", "0.2.1-node"), 0);
});

test("public config hides disabled announcements", () => {
  assert.equal(publicConfig(normalizeSettings({ announcement: { enabled: false, text: "hi" } })).announcement, null);
  assert.equal(publicConfig(normalizeSettings({ announcement: { enabled: true, text: "hi", tone: "warn" } })).announcement?.tone, "warn");
});

test("quality and reward rules follow admin settings", () => {
  assert.equal(classifyReading(900, 20_000, {}, { warmupMs: 10_000, flatlineRun: 30 }).flag, "ok");
  assert.equal(classifyReading(900, 900_000, { last: 900, run: 4 }, { warmupMs: 0, flatlineRun: 5 }).flag, "flatline");
  assert.equal(rewardFor(true, 0, { perUpload: 50_000, dailyCap: 60_000 }), 50_000);
  assert.equal(rewardFor(true, 50_000, { perUpload: 50_000, dailyCap: 60_000 }), 10_000);
});

test("seo: search engines stay off unless explicitly on; bad paths are dropped", () => {
  assert.deepEqual(normalizeSettings({}).seo, { indexing: false, disallow: [] });
  assert.equal(normalizeSettings(null).seo.indexing, false);
  assert.equal(normalizeSettings({ seo: { indexing: "yes" } }).seo.indexing, false);
  assert.equal(normalizeSettings({ seo: { indexing: true } }).seo.indexing, true);
  assert.deepEqual(normalizeSettings({ seo: { indexing: true, disallow: ["/explorer/uploads", "/nodes/*", "no-slash", "/bad path", 7] } }).seo.disallow, ["/explorer/uploads", "/nodes/*"]);
});

test("community links accept only Discord invites, server IDs, and X profiles", () => {
  const ok = normalizeSettings({ community: { discordUrl: "https://discord.gg/roint", discordServerId: "1567742772834861166", xUrl: "https://x.com/roint_network" } });
  assert.deepEqual(ok.community, { discordUrl: "https://discord.gg/roint", discordServerId: "1567742772834861166", xUrl: "https://x.com/roint_network" });
  const bad = normalizeSettings({ community: { discordUrl: "https://evil.example/discord", discordServerId: "abc", xUrl: "javascript:alert(1)" } });
  assert.deepEqual(bad.community, { discordUrl: null, discordServerId: null, xUrl: null });
});

test("funding keeps valid ledger entries, newest first, and sane goals", () => {
  const settings = normalizeSettings({
    funding: {
      kitPriceUsd: 30,
      kitGoal: 0,
      spent: [
        { date: "2026-10-01", label: "Hosting, October", amountUsd: 24.5, link: "https://example.com/r1" },
        { date: "2026-11-01", label: "10 ESP32 boards", amountUsd: 61.333, link: "http://insecure" },
        { date: "yesterday", label: "bad", amountUsd: 5 },
        { date: "2026-11-02", label: "negative", amountUsd: -5 },
      ],
    },
  });
  assert.equal(settings.funding.kitPriceUsd, 30);
  assert.equal(settings.funding.kitGoal, 40);
  assert.deepEqual(settings.funding.spent, [
    { date: "2026-11-01", label: "10 ESP32 boards", amountUsd: 61.33, link: null },
    { date: "2026-10-01", label: "Hosting, October", amountUsd: 24.5, link: "https://example.com/r1" },
  ]);
});

test("spotlight: cleaned on read, hidden until it is ready", () => {
  const settings = normalizeSettings({
    spotlight: {
      enabled: true,
      kind: "nonsense",
      title: "  Open source  ",
      body: "The firmware is public.",
      proofs: [{ label: "Release", href: "https://github.com/roint-network/roint-firmware" }, { label: "Bad", href: "javascript:alert(1)" }, { label: "", href: "/guide" }],
      ctaLabel: "Read the guide",
      ctaHref: "/guide",
      endsAt: "soon",
      version: 3,
    },
  });
  assert.equal(settings.spotlight.kind, "milestone");
  assert.equal(settings.spotlight.title, "Open source");
  assert.deepEqual(settings.spotlight.proofs, [{ label: "Release", href: "https://github.com/roint-network/roint-firmware" }]);
  assert.equal(settings.spotlight.endsAt, null);
  assert.equal(publicConfig(settings).spotlight?.version, 3);
  assert.equal(publicConfig(DEFAULT_SETTINGS).spotlight, null);
});

test("spotlight: awards and partners need proof; ended ones stop", () => {
  const base = { ...DEFAULT_SETTINGS.spotlight, enabled: true, title: "An award", body: "We won it." };
  assert.equal(spotlightReady({ ...base, kind: "award" }), false);
  assert.equal(spotlightReady({ ...base, kind: "award", proofs: [{ label: "The jury's list", href: "https://example.org/winners" }] }), true);
  assert.equal(spotlightReady({ ...base, endsAt: "2026-11-04" }, "2026-11-05"), false);
  assert.equal(spotlightReady({ ...base, endsAt: "2026-11-05" }, "2026-11-05"), true);
});

test("spotlight: translations keep known languages and drop empty ones", () => {
  const settings = normalizeSettings({
    spotlight: {
      title: "Open source",
      body: "Public now.",
      translations: { ko: { title: " 오픈 소스 ", body: "이제 공개", ctaLabel: "", proofs: ["릴리스", 7] }, de: { title: "Offen" }, fr: { title: "", body: "" } },
    },
  });
  assert.deepEqual(Object.keys(settings.spotlight.translations), ["ko"]);
  assert.equal(settings.spotlight.translations.ko?.title, "오픈 소스");
  assert.deepEqual(settings.spotlight.translations.ko?.proofs, ["릴리스", ""]);
});
