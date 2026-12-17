import "server-only";

// Docs in the reader's language: the English page with translated text laid over it.

import type { Metadata } from "next";
import { cache } from "react";
import type { DocPage } from "@/app/[locale]/(site)/docs/docs-content";
import { isTranslatedPath, localizePath, type Locale } from "@/app/i18n/config";
import { translatedAlternates } from "@/app/i18n/seo";
import type { DevDoc } from "@/app/lib/dev-docs";
import { renderDoc } from "@/app/lib/dev-render";
import { pageMetadata } from "@/app/lib/site-metadata";
import { getLocale, getMessages } from "@/app/i18n/server";
import type { DocsLabels } from "@/app/lib/docs-nav";
import type { DocSectionText, DocsTranslation, DocText, DevDocText } from "./types";

const catalogs: Record<Exclude<Locale, "en">, () => Promise<{ default: DocsTranslation }>> = {
  es: () => import("./es"),
  fr: () => import("./fr"),
  pt: () => import("./pt"),
  tr: () => import("./tr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  th: () => import("./th"),
};

export const docsTranslation = cache(async (locale: Locale): Promise<DocsTranslation | null> =>
  locale === "en" ? null : (await catalogs[locale]()).default,
);

/** Same length as English or not used at all, so a stale translation can't drop or shift items. */
const same = <T,>(english: T[] | undefined, text: T[] | undefined): T[] | undefined =>
  english && text && text.length === english.length ? text : english;

function section(english: DocPage["sections"][number], text: DocSectionText | undefined): DocPage["sections"][number] {
  if (!text) return english;
  return {
    ...english,
    title: text.title ?? english.title,
    paragraphs: same(english.paragraphs, text.paragraphs),
    bullets: same(english.bullets, text.bullets),
    steps: english.steps && same(english.steps, text.steps)?.map((step, i) => ({ ...english.steps![i]!, title: step.title, detail: step.detail })),
    links: english.links && (same(english.links.map((link) => link.label), text.links) ?? []).map((label, i) => ({ ...english.links![i]!, label })),
    table: english.table && text.table && text.table.head.length === english.table.head.length && text.table.rows.length === english.table.rows.length ? text.table : english.table,
    callout: english.callout && (text.callout ?? english.callout),
    codeLabel: english.codeLabel && (text.codeLabel ?? english.codeLabel),
    image: english.image && (text.image ? { ...english.image, ...text.image } : english.image),
  };
}

/** A /docs page in this language, or English where it isn't translated. */
export function localizeDoc(page: DocPage, text: DocText | undefined): DocPage {
  if (!text) return page;
  return { ...page, title: text.title, description: text.description, sections: page.sections.map((item) => section(item, text.sections[item.id])) };
}

/** A /developers article in this language, or English where it isn't translated. */
export function localizeDevDoc(doc: DevDoc, text: DevDocText | undefined): DevDoc {
  return text ? { ...doc, title: text.title, description: text.description, body: text.body } : doc;
}

/** Tab, group and page titles for the docs navigation in the current language. */
export async function docsLabels(): Promise<DocsLabels> {
  const [messages, text] = await Promise.all([getMessages(), getLocale().then(docsTranslation)]);
  return { ui: messages.docs, text };
}

/** Site links inside rendered HTML stay in the reader's language (/docs/x → /fr/docs/x). */
const localizeLinks = (html: string, locale: Locale) =>
  locale === "en" ? html : html.replace(/href="(\/[^"]*)"/g, (_, path: string) => `href="${localizePath(path, locale)}"`);

/** A /docs page in the current language, and whether it is really translated. */
export async function docInLanguage(page: DocPage) {
  const locale = await getLocale();
  const text = (await docsTranslation(locale))?.docs[page.slug];
  const source = text ? `app/i18n/docs/${locale}.ts` : "app/[locale]/(site)/docs/docs-content.ts";
  return { page: localizeDoc(page, text), translated: isTranslatedPath(`/docs/${page.slug}`) && (locale === "en" || Boolean(text)), source };
}

/** A /developers article in the current language, rendered. */
export async function devDocInLanguage(doc: DevDoc, path: string) {
  const locale = await getLocale();
  const [messages, translation] = await Promise.all([getMessages(), docsTranslation(locale)]);
  const text = translation?.dev[doc.slug];
  const localized = localizeDevDoc(doc, text);
  const { html, headings } = renderDoc(localized.body, { callouts: messages.docs.callouts, copy: messages.docs.copy });
  const source = text ? `app/i18n/docs/${locale}.ts` : "app/lib/dev-docs.ts";
  return { doc: localized, html: localizeLinks(html, locale), headings, translated: isTranslatedPath(path) && (locale === "en" || Boolean(text)), source };
}

/**
 * Metadata for a docs page: a translated page gets its own canonical URL and hreflang links,
 * any other page points search engines at English (as before).
 */
export async function docsMetadata({ title, description, path, translated }: { title: string; description: string; path: string; translated: boolean }): Promise<Metadata> {
  if (!translated) return pageMetadata({ title, description, path, type: "article" });
  return { title, description, ...(await translatedAlternates(path)) };
}
