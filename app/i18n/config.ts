// Languages of the public site. English is the source language and has no URL prefix
// (/explorer); every other language lives under its code (/fr/explorer). To add a language,
// add it here and add messages/<code>.json (see TRANSLATING.md). Safe for client and server.

import { TRANSLATED_DOC_PATHS } from "./docs/translated.ts";

export const LOCALES = [
  { code: "en", name: "English", english: "English", hreflang: "en", dir: "ltr" },
  { code: "es", name: "Español", english: "Spanish", hreflang: "es", dir: "ltr" },
  { code: "fr", name: "Français", english: "French", hreflang: "fr", dir: "ltr" },
  { code: "pt", name: "Português", english: "Portuguese", hreflang: "pt-BR", dir: "ltr" },
  { code: "tr", name: "Türkçe", english: "Turkish", hreflang: "tr", dir: "ltr" },
  { code: "zh", name: "简体中文", english: "Chinese (Simplified)", hreflang: "zh-Hans", dir: "ltr" },
  { code: "ja", name: "日本語", english: "Japanese", hreflang: "ja", dir: "ltr" },
  { code: "ko", name: "한국어", english: "Korean", hreflang: "ko", dir: "ltr" },
  { code: "th", name: "ไทย", english: "Thai", hreflang: "th", dir: "ltr" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_CODES = LOCALES.map((locale) => locale.code) as Locale[];
/** Set when a visitor picks a language; the proxy then sends unprefixed URLs to that language. */
export const LOCALE_COOKIE = "roint-locale";

export const isLocale = (value: string | undefined | null): value is Locale => LOCALE_CODES.includes(value as Locale);
export const localeInfo = (code: Locale) => LOCALES.find((locale) => locale.code === code)!;

/**
 * Pages whose content is translated. Every other page shows the translated menus around
 * English content, with a notice, and points search engines at the English page.
 */
export const TRANSLATED_PATHS = ["/", "/intelligence", "/support", "/about", "/contact", "/faq", "/testnet", "/use-cases", "/leaderboard", "/whitepaper", "/guide", ...TRANSLATED_DOC_PATHS];
export const isTranslatedPath = (path: string) => TRANSLATED_PATHS.includes(path);

/** Paths outside the localized site: the contributor app, stickers, APIs, and files. */
const UNLOCALIZED = /^\/(app|sticker|api|v1|_next)(\/|$)|\.[a-z0-9]+$/i;

/** "/fr/explorer" → "/explorer". */
export function stripLocale(path: string): string {
  const segment = path.split("/")[1];
  if (!isLocale(segment)) return path;
  const rest = path.slice(segment.length + 1);
  return rest === "" ? "/" : rest;
}

/** A site path in a language: ("/explorer", "fr") → "/fr/explorer"; English stays unprefixed. */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith("/") || path.startsWith("//") || UNLOCALIZED.test(path.split(/[?#]/)[0]!)) return path;
  const bare = stripLocale(path);
  if (locale === DEFAULT_LOCALE) return bare;
  return bare === "/" ? `/${locale}` : /^\/[?#]/.test(bare) ? `/${locale}${bare.slice(1)}` : `/${locale}${bare}`;
}

/** The language a browser path is in. */
export function localeOfPath(path: string): Locale {
  const segment = path.split("/")[1];
  return isLocale(segment) ? segment : DEFAULT_LOCALE;
}

/**
 * The supported language a browser asks for first (Accept-Language, by quality), or null.
 * "ko-KR,ko;q=0.9,en;q=0.8" → "ko"; "en-GB,ko;q=0.5" → "en"; "de-DE" → null. Chinese variants
 * all map to zh (Simplified) and Portuguese to pt.
 */
export function preferredLocale(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const tags = header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = Number(params.find((param) => param.trim().startsWith("q="))?.trim().slice(2) ?? 1);
      return { base: tag.trim().toLowerCase().split("-")[0]!, q: Number.isFinite(q) ? q : 0, index };
    })
    .filter((item) => item.base && item.base !== "*" && item.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { base } of tags) if (isLocale(base)) return base;
  return null;
}

/** `{name}` placeholders. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
