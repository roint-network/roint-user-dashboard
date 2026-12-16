import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { LOCALES, localizePath } from "@/app/i18n/config";
import { SITE_URL } from "@/app/lib/blog";
import { getSettings } from "@/app/lib/settings-server";
import { isHiddenFromSearch, sitePages } from "@/app/lib/site-pages";

/** Every public page (app/lib/site-pages.ts), minus those hidden in Settings → SEO. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { seo } = await getSettings();
  // Empty until search engines are allowed (admin console → SEO).
  if (!seo.indexing) return [];
  const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
  const pages = (await sitePages()).filter((page) => !isHiddenFromSearch(page.path, seo.disallow));
  return pages.map((page) => {
    // Translated pages: every language version lists all the others (hreflang).
    const base = page.translationOf ?? (pages.some((other) => other.translationOf === page.path) ? page.path : null);
    const languages = base === null ? undefined : {
      ...Object.fromEntries(LOCALES.map((locale) => [locale.hreflang, url(localizePath(base, locale.code))])),
      "x-default": url(base),
    };
    return {
      url: url(page.path),
      // Only real change dates (blog posts): a lastmod that is always "now" teaches crawlers to ignore it.
      lastModified: page.lastModified ? new Date(page.lastModified) : undefined,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      ...(languages ? { alternates: { languages } } : {}),
    };
  });
}
