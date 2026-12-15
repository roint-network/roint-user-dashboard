// Every public page of roint.network, in one list: the sitemap is built from it, and the admin
// console reads it (GET /api/public/pages) for its SEO controls, so a new page shows up in both
// once it is added here (or to the docs, developer docs, or blog it comes from).

import type { MetadataRoute } from "next";
import { docsPages } from "@/app/[locale]/(site)/docs/docs-content";
import { DEFAULT_LOCALE, LOCALES, localizePath, TRANSLATED_PATHS } from "@/app/i18n/config";
import { allPosts, BLOG_CATEGORIES } from "@/app/lib/blog";
import { DEV_DOCS, devDocHref } from "@/app/lib/dev-docs";
import { referenceGroups } from "@/app/lib/docs-nav";
import { networkDb } from "@/app/lib/network-db";

export { isHiddenFromSearch } from "./seo-paths.ts";

type ChangeFrequency = MetadataRoute.Sitemap[number]["changeFrequency"];
export type PageGroup = "page" | "docs" | "developers" | "blog" | "translation";

export type SitePage = {
  path: string;
  group: PageGroup;
  priority: number;
  changeFrequency: ChangeFrequency;
  lastModified?: string;
  /** For pages in every language: the English path this is a version of. */
  translationOf?: string;
};

/** The site's own pages (not docs, developer docs, or blog posts). */
export const PAGES: { path: string; priority: number; changeFrequency: ChangeFrequency }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/explorer", priority: 0.9, changeFrequency: "always" },
  { path: "/blog", priority: 0.9, changeFrequency: "daily" },
  { path: "/developers", priority: 0.8, changeFrequency: "weekly" },
  { path: "/developers/reference", priority: 0.7, changeFrequency: "weekly" },
  { path: "/developers/guides", priority: 0.7, changeFrequency: "weekly" },
  { path: "/intelligence", priority: 0.7, changeFrequency: "daily" },
  { path: "/leaderboard", priority: 0.6, changeFrequency: "hourly" },
  { path: "/whitepaper", priority: 0.6, changeFrequency: "monthly" },
  { path: "/guide", priority: 0.8, changeFrequency: "monthly" },
  { path: "/explorer/commitments", priority: 0.5, changeFrequency: "hourly" },
  { path: "/about", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/testnet", priority: 0.6, changeFrequency: "monthly" },
  { path: "/use-cases", priority: 0.7, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/support", priority: 0.4, changeFrequency: "monthly" },
  { path: "/brand", priority: 0.3, changeFrequency: "yearly" },
];

export async function sitePages(): Promise<SitePage[]> {
  const pages: SitePage[] = [
    ...PAGES.map((page) => ({ ...page, group: "page" as const })),
    ...docsPages.map((doc) => ({ path: `/docs/${doc.slug}`, group: "docs" as const, priority: 0.6, changeFrequency: "monthly" as const })),
    ...DEV_DOCS.map((doc) => ({ path: devDocHref(doc), group: "developers" as const, priority: 0.7, changeFrequency: "monthly" as const })),
    ...referenceGroups().map((group) => ({ path: `/developers/reference/${group.slug}`, group: "developers" as const, priority: 0.6, changeFrequency: "weekly" as const })),
    ...BLOG_CATEGORIES.map((category) => ({ path: `/blog/category/${category.id}`, group: "blog" as const, priority: 0.5, changeFrequency: "weekly" as const })),
  ];
  for (const path of TRANSLATED_PATHS) {
    for (const locale of LOCALES.filter((item) => item.code !== DEFAULT_LOCALE)) {
      pages.push({ path: localizePath(path, locale.code), group: "translation", priority: 0.6, changeFrequency: "weekly", translationOf: path });
    }
  }
  try {
    const posts = await allPosts(await networkDb());
    pages.push(...posts.map((post) => ({ path: `/blog/${post.slug}`, group: "blog" as const, priority: 0.7, changeFrequency: "monthly" as const, lastModified: new Date(post.updatedAt).toISOString() })));
  } catch (error) {
    console.error("Site pages: blog posts unavailable.", error);
  }
  return pages;
}
