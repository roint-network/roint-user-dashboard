import "server-only";

import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, localizePath } from "./config";
import { getLocale } from "./server";

/**
 * Metadata for a translated page: its canonical URL in this language, hreflang links to every
 * language (x-default is English), and indexing on (the layout turns it off for untranslated pages).
 */
export async function translatedAlternates(path: string): Promise<Pick<Metadata, "alternates" | "robots" | "openGraph">> {
  const locale = await getLocale();
  return {
    alternates: {
      canonical: localizePath(path, locale),
      languages: { ...Object.fromEntries(LOCALES.map((item) => [item.hreflang, localizePath(path, item.code)])), "x-default": localizePath(path, DEFAULT_LOCALE) },
      types: { "application/rss+xml": "/blog/rss.xml" },
    },
    robots: { index: true, follow: true },
    openGraph: { locale: LOCALES.find((item) => item.code === locale)!.hreflang.replace("-", "_") },
  };
}
