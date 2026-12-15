// Network settings controlled from the admin console and read live by the network server.
// Kept free of server-only imports so the defaults and helpers are unit-testable.

export type ChainConfig = {
  chainId: number;
  name: string;
  rpcUrl: string;
  explorerUrl: string;
  faucetUrl: string | null;
  currency: string;
  /** NodeRegistry contract on this chain (on-chain node identity), or null until deployed. */
  registryAddress: string | null;
  /** tROINT ERC-20 and its RewardDistributor (cumulative Merkle claims), or null until deployed. */
  tokenAddress: string | null;
  distributorAddress: string | null;
};

export type NetworkMode = "testnet" | "mainnet";

export type FundingEntry = { date: string; label: string; amountUsd: number; link: string | null };

export const SPOTLIGHT_KINDS = ["milestone", "release", "partner", "award"] as const;
export type SpotlightKind = (typeof SPOTLIGHT_KINDS)[number];
export type SpotlightProof = { label: string; href: string };
/** The site's languages besides English; each may have its own spotlight text. */
export const SPOTLIGHT_LOCALES = ["es", "fr", "ja", "ko", "pt", "tr", "zh", "th"] as const;
export type SpotlightLocale = (typeof SPOTLIGHT_LOCALES)[number];
/** One language's text. Links stay shared; an empty field falls back to English. */
export type SpotlightText = { title: string; body: string; ctaLabel: string; proofs: string[] };
export type Spotlight = {
  enabled: boolean;
  kind: SpotlightKind;
  title: string;
  body: string;
  /** Where a visitor can check the claim: a release, a transaction, the partner's own page. */
  proofs: SpotlightProof[];
  ctaLabel: string;
  ctaHref: string;
  translations: Partial<Record<SpotlightLocale, SpotlightText>>;
  /** Last day it shows (YYYY-MM-DD, UTC), or null for no end. */
  endsAt: string | null;
  /** Bumped on every content change, so visitors who closed an older spotlight see the new one. */
  version: number;
};

export type NetworkSettings = {
  network: NetworkMode;
  chains: Record<NetworkMode, ChainConfig>;
  /** New nodes can join. */
  joinOpen: boolean;
  /** Uploads are accepted (false = maintenance mode; nodes keep retrying). */
  ingestEnabled: boolean;
  rewardsEnabled: boolean;
  /** Micro-tROINT per valid upload and per node per UTC day. */
  rewardPerUpload: number;
  dailyCapPerNode: number;
  warmupSeconds: number;
  flatlineRun: number;
  /** Uploads from older firmware are stored but not rewarded. */
  minFirmware: string;
  anchoringEnabled: boolean;
  anchorIntervalMinutes: number;
  aiMinExamples: number;
  announcement: { enabled: boolean; text: string; tone: "info" | "warn" };
  /**
   * Demo network: simulated nodes (scripts/simulator) are shown, badged as simulated, and the
   * simulator uploads. Off (the default): they are hidden from public lists, maps, and counts and
   * the simulator idles. Never affects real data, rewards, or the open datasets.
   */
  demoNetwork: boolean;
  /**
   * Search engines. Off (the default, and the fallback whenever settings can't be read): every
   * public page is sent with X-Robots-Tag noindex, robots.txt disallows everything, and the
   * sitemap is empty. `disallow` adds paths to robots.txt when indexing is on.
   */
  seo: { indexing: boolean; disallow: string[] };
  /**
   * Google Analytics 4. Null (the default): never loaded. Set: visitors are asked first, and the
   * script loads only after they accept; advertising features stay off.
   */
  analytics: { gaMeasurementId: string | null };
  /**
   * Community channels shown on the site. Null: the link is hidden. With the Discord server ID and
   * the server widget turned on, the site also shows how many members are online, and uses the
   * widget's invite when no invite link is set.
   */
  community: { discordUrl: string | null; discordServerId: string | null; xUrl: string | null };
  /**
   * The "sponsor a kit" goal and the spending ledger (admin console). Not shown on the site while
   * online donations are paused.
   */
  funding: { kitPriceUsd: number; kitGoal: number; spent: FundingEntry[] };
  /**
   * The popup visitors see once on the public site. Partner and award spotlights need at least
   * one proof link: the site never shows a claim a visitor can't check.
   */
  spotlight: Spotlight;
  revision: number;
  updatedAt: string | null;
  updatedBy: string | null;
};

export const CHAIN_PRESETS: Record<NetworkMode, ChainConfig> = {
  testnet: {
    chainId: 9990,
    name: "Peaq Agung Testnet",
    rpcUrl: "https://wss-async-agung.peaq.xyz",
    explorerUrl: "https://agung-testnet.subscan.io",
    faucetUrl: "https://docs.peaq.xyz/peaqchain/build/getting-started/get-test-tokens",
    currency: "AGUNG",
    registryAddress: null,
    tokenAddress: null,
    distributorAddress: null,
  },
  mainnet: {
    chainId: 3338,
    name: "Peaq",
    rpcUrl: "https://peaq.api.onfinality.io/public",
    explorerUrl: "https://peaq.subscan.io",
    faucetUrl: null,
    currency: "PEAQ",
    registryAddress: null,
    tokenAddress: null,
    distributorAddress: null,
  },
};

export const DEFAULT_SETTINGS: NetworkSettings = {
  network: "testnet",
  chains: CHAIN_PRESETS,
  joinOpen: true,
  ingestEnabled: true,
  rewardsEnabled: true,
  rewardPerUpload: 10_000,
  dailyCapPerNode: 50_000_000,
  warmupSeconds: 60,
  flatlineRun: 30,
  minFirmware: "0.2.0-node",
  anchoringEnabled: true,
  anchorIntervalMinutes: 10,
  aiMinExamples: 5,
  announcement: { enabled: false, text: "", tone: "info" },
  demoNetwork: false,
  seo: { indexing: false, disallow: [] },
  analytics: { gaMeasurementId: null },
  community: { discordUrl: null, discordServerId: null, xUrl: null },
  funding: { kitPriceUsd: 25, kitGoal: 40, spent: [] },
  spotlight: { enabled: false, kind: "milestone", title: "", body: "", proofs: [], ctaLabel: "", ctaHref: "", translations: {}, endsAt: null, version: 0 },
  revision: 0,
  updatedAt: null,
  updatedBy: null,
};

/** A Google Analytics 4 measurement ID, like G-ABC123DEF4. */
export const GA_ID = /^G-[A-Z0-9]{4,15}$/;

/** Community links: Discord invites and X profiles only. */
export const DISCORD_URL = /^https:\/\/(discord\.gg|discord\.com\/invite)\/[\w-]{2,64}$/;
export const DISCORD_ID = /^\d{17,20}$/;
export const X_URL = /^https:\/\/(x\.com|twitter\.com)\/\w{1,15}$/;

/** A spotlight link: a site path or an https URL. */
export const SPOTLIGHT_HREF = /^(\/[\w\-./?=&#%]{0,200}|https:\/\/[^\s"'<>]{4,300})$/;

/** Whether a spotlight can be shown: on, written, proven where it claims something, not ended. */
export function spotlightReady(spotlight: Spotlight, today?: string): boolean {
  if (!spotlight.enabled || !spotlight.title || !spotlight.body) return false;
  if ((spotlight.kind === "partner" || spotlight.kind === "award") && spotlight.proofs.length === 0) return false;
  // The clock is read only when there is an end date: the site's prerender (defaults: off) never reads it.
  return !spotlight.endsAt || spotlight.endsAt >= (today ?? new Date().toISOString().slice(0, 10));
}

/** A path robots.txt may disallow: starts with "/", letters, digits, - _ . / and * only. */
export const SEO_PATH = /^\/[\w\-./*]{0,200}$/;

/** Fills any missing or malformed field from the defaults, so a partial document is always safe. */
export function normalizeSettings(raw: unknown): NetworkSettings {
  const doc = (raw && typeof raw === "object" ? raw : {}) as Partial<NetworkSettings> & Record<string, unknown>;
  const num = (value: unknown, fallback: number, min: number, max: number) =>
    typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
  const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
  const address = (value: unknown, fallback: string | null) =>
    typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value) ? value : value === null ? null : fallback;
  const chain = (value: unknown, fallback: ChainConfig): ChainConfig => {
    const c = (value && typeof value === "object" ? value : {}) as Partial<ChainConfig>;
    return {
      chainId: num(c.chainId, fallback.chainId, 1, 2 ** 31),
      name: typeof c.name === "string" && c.name ? c.name : fallback.name,
      rpcUrl: typeof c.rpcUrl === "string" && /^https?:\/\//.test(c.rpcUrl) ? c.rpcUrl : fallback.rpcUrl,
      explorerUrl: typeof c.explorerUrl === "string" && /^https?:\/\//.test(c.explorerUrl) ? c.explorerUrl : fallback.explorerUrl,
      faucetUrl: c.faucetUrl === null || (typeof c.faucetUrl === "string" && /^https?:\/\//.test(c.faucetUrl)) ? c.faucetUrl ?? null : fallback.faucetUrl,
      currency: typeof c.currency === "string" && c.currency ? c.currency : fallback.currency,
      registryAddress: address(c.registryAddress, fallback.registryAddress),
      tokenAddress: address(c.tokenAddress, fallback.tokenAddress),
      distributorAddress: address(c.distributorAddress, fallback.distributorAddress),
    };
  };
  const chains = (doc.chains ?? {}) as Partial<Record<NetworkMode, unknown>>;
  const announcement = (doc.announcement ?? {}) as Partial<NetworkSettings["announcement"]>;
  const seo = (doc.seo ?? {}) as Partial<NetworkSettings["seo"]>;
  const analytics = (doc.analytics ?? {}) as Partial<NetworkSettings["analytics"]>;
  const community = (doc.community ?? {}) as Partial<NetworkSettings["community"]>;
  const funding = (doc.funding ?? {}) as Partial<NetworkSettings["funding"]>;
  const spotlight = (doc.spotlight ?? {}) as Partial<Spotlight>;
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  const href = (value: unknown) => (typeof value === "string" && SPOTLIGHT_HREF.test(value) ? value : "");
  const entry = (value: unknown): FundingEntry | null => {
    const e = (value && typeof value === "object" ? value : {}) as Partial<FundingEntry>;
    if (typeof e.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || typeof e.label !== "string" || !e.label.trim()) return null;
    if (typeof e.amountUsd !== "number" || !Number.isFinite(e.amountUsd) || e.amountUsd <= 0 || e.amountUsd > 10_000_000) return null;
    return { date: e.date, label: e.label.trim().slice(0, 120), amountUsd: Math.round(e.amountUsd * 100) / 100, link: typeof e.link === "string" && /^https:\/\//.test(e.link) ? e.link.slice(0, 300) : null };
  };
  return {
    network: doc.network === "mainnet" ? "mainnet" : "testnet",
    chains: { testnet: chain(chains.testnet, CHAIN_PRESETS.testnet), mainnet: chain(chains.mainnet, CHAIN_PRESETS.mainnet) },
    joinOpen: bool(doc.joinOpen, DEFAULT_SETTINGS.joinOpen),
    ingestEnabled: bool(doc.ingestEnabled, DEFAULT_SETTINGS.ingestEnabled),
    rewardsEnabled: bool(doc.rewardsEnabled, DEFAULT_SETTINGS.rewardsEnabled),
    rewardPerUpload: num(doc.rewardPerUpload, DEFAULT_SETTINGS.rewardPerUpload, 0, 1_000_000_000),
    dailyCapPerNode: num(doc.dailyCapPerNode, DEFAULT_SETTINGS.dailyCapPerNode, 0, 1_000_000_000_000),
    warmupSeconds: num(doc.warmupSeconds, DEFAULT_SETTINGS.warmupSeconds, 0, 3600),
    flatlineRun: num(doc.flatlineRun, DEFAULT_SETTINGS.flatlineRun, 2, 10_000),
    minFirmware: typeof doc.minFirmware === "string" && /^\d+\.\d+\.\d+(-[a-z]+)?$/.test(doc.minFirmware) ? doc.minFirmware : DEFAULT_SETTINGS.minFirmware,
    anchoringEnabled: bool(doc.anchoringEnabled, DEFAULT_SETTINGS.anchoringEnabled),
    anchorIntervalMinutes: num(doc.anchorIntervalMinutes, DEFAULT_SETTINGS.anchorIntervalMinutes, 1, 1440),
    aiMinExamples: num(doc.aiMinExamples, DEFAULT_SETTINGS.aiMinExamples, 1, 1000),
    announcement: {
      enabled: bool(announcement.enabled, false),
      text: typeof announcement.text === "string" ? announcement.text.slice(0, 280) : "",
      tone: announcement.tone === "warn" ? "warn" : "info",
    },
    demoNetwork: bool(doc.demoNetwork, false),
    seo: {
      indexing: bool(seo.indexing, false),
      disallow: Array.isArray(seo.disallow) ? seo.disallow.filter((path): path is string => typeof path === "string" && SEO_PATH.test(path)).slice(0, 50) : [],
    },
    analytics: { gaMeasurementId: typeof analytics.gaMeasurementId === "string" && GA_ID.test(analytics.gaMeasurementId) ? analytics.gaMeasurementId : null },
    community: {
      discordUrl: typeof community.discordUrl === "string" && DISCORD_URL.test(community.discordUrl) ? community.discordUrl : null,
      discordServerId: typeof community.discordServerId === "string" && DISCORD_ID.test(community.discordServerId) ? community.discordServerId : null,
      xUrl: typeof community.xUrl === "string" && X_URL.test(community.xUrl) ? community.xUrl : null,
    },
    funding: {
      kitPriceUsd: num(funding.kitPriceUsd, DEFAULT_SETTINGS.funding.kitPriceUsd, 1, 10_000),
      kitGoal: num(funding.kitGoal, DEFAULT_SETTINGS.funding.kitGoal, 1, 100_000),
      spent: Array.isArray(funding.spent) ? funding.spent.map(entry).filter((e): e is FundingEntry => e !== null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200) : [],
    },
    spotlight: {
      enabled: bool(spotlight.enabled, false),
      kind: SPOTLIGHT_KINDS.includes(spotlight.kind as SpotlightKind) ? (spotlight.kind as SpotlightKind) : "milestone",
      title: text(spotlight.title, 80),
      body: text(spotlight.body, 280),
      proofs: Array.isArray(spotlight.proofs)
        ? spotlight.proofs
            .map((proof) => ({ label: text((proof as Partial<SpotlightProof>)?.label, 60), href: href((proof as Partial<SpotlightProof>)?.href) }))
            .filter((proof) => proof.label && proof.href)
            .slice(0, 3)
        : [],
      ctaLabel: text(spotlight.ctaLabel, 30),
      ctaHref: href(spotlight.ctaHref),
      translations: Object.fromEntries(
        SPOTLIGHT_LOCALES.flatMap((locale) => {
          const raw = ((spotlight.translations ?? {}) as Record<string, Partial<SpotlightText> | undefined>)[locale];
          if (!raw || typeof raw !== "object") return [];
          const value = { title: text(raw.title, 80), body: text(raw.body, 280), ctaLabel: text(raw.ctaLabel, 30), proofs: Array.isArray(raw.proofs) ? raw.proofs.slice(0, 3).map((label) => text(label, 60)) : [] };
          return value.title || value.body || value.ctaLabel || value.proofs.some(Boolean) ? [[locale, value]] : [];
        }),
      ),
      endsAt: typeof spotlight.endsAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(spotlight.endsAt) ? spotlight.endsAt : null,
      version: num(spotlight.version, 0, 0, Number.MAX_SAFE_INTEGER),
    },
    revision: num(doc.revision, 0, 0, Number.MAX_SAFE_INTEGER),
    updatedAt: (() => {
      const value: unknown = doc.updatedAt;
      return typeof value === "string" ? value : value instanceof Date ? value.toISOString() : null;
    })(),
    updatedBy: typeof doc.updatedBy === "string" ? doc.updatedBy : null,
  };
}

export function activeChain(settings: NetworkSettings): ChainConfig {
  return settings.chains[settings.network];
}

/** Compares "0.2.1-node"-style versions by their numeric part. */
export function compareFirmware(a: string, b: string): number {
  const parts = (version: string) => (version.match(/^(\d+)\.(\d+)\.(\d+)/)?.slice(1) ?? ["0", "0", "0"]).map(Number);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i]! - y[i]!;
  return 0;
}

/** What the public site may know about the settings. */
export function publicConfig(settings: NetworkSettings) {
  return {
    network: settings.network,
    chain: activeChain(settings),
    joinOpen: settings.joinOpen,
    ingestEnabled: settings.ingestEnabled,
    rewardsEnabled: settings.rewardsEnabled,
    rewardPerUpload: settings.rewardPerUpload,
    dailyCapPerNode: settings.dailyCapPerNode,
    minFirmware: settings.minFirmware,
    announcement: settings.announcement.enabled && settings.announcement.text ? settings.announcement : null,
    demoNetwork: settings.demoNetwork,
    gaMeasurementId: settings.analytics.gaMeasurementId,
    spotlight: spotlightReady(settings.spotlight) ? settings.spotlight : null,
  };
}

export type PublicConfig = ReturnType<typeof publicConfig>;
