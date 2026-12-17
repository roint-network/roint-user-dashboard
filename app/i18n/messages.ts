// Message catalogs. English is the source and the shape every language follows; other languages
// are merged over it, so a missing or new string shows in English instead of breaking a page.

import en from "./messages/en.json";
import type { Locale } from "./config";

export type Messages = typeof en;

const catalogs: Record<Locale, () => Promise<unknown>> = {
  en: async () => en,
  es: () => import("./messages/es.json").then((module) => module.default),
  fr: () => import("./messages/fr.json").then((module) => module.default),
  pt: () => import("./messages/pt.json").then((module) => module.default),
  tr: () => import("./messages/tr.json").then((module) => module.default),
  zh: () => import("./messages/zh.json").then((module) => module.default),
  ja: () => import("./messages/ja.json").then((module) => module.default),
  ko: () => import("./messages/ko.json").then((module) => module.default),
  th: () => import("./messages/th.json").then((module) => module.default),
};

/** Deep merge: objects key by key; arrays and strings are taken whole when the translation has them. */
function merge<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) return base;
  if (Array.isArray(base)) return (Array.isArray(override) && override.length === base.length ? override.map((item, i) => merge(base[i], item)) : base) as T;
  if (typeof base === "object" && base !== null) {
    if (typeof override !== "object") return base;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(base)) out[key] = merge(value, (override as Record<string, unknown>)[key]);
    return out as T;
  }
  return (typeof override === typeof base ? override : base) as T;
}

export async function loadMessages(locale: Locale): Promise<Messages> {
  return locale === "en" ? en : merge(en, await catalogs[locale]());
}

/** The strings client components need (sent to the browser), not whole pages. */
export const clientMessages = (messages: Messages) => ({ nav: messages.nav, footer: messages.footer, i18n: messages.i18n, live: messages.live, notFound: messages.notFound, testnet: messages.testnet, engage: messages.engage, docs: messages.docs });
export type ClientMessages = ReturnType<typeof clientMessages>;
