import assert from "node:assert/strict";
import { test } from "node:test";
import { docsPages, type DocPage } from "../app/[locale]/(site)/docs/docs-content.ts";
import { LOCALES } from "../app/i18n/config.ts";
import { TRANSLATED_DOC_PATHS } from "../app/i18n/docs/translated.ts";
import type { DocsTranslation, DocText } from "../app/i18n/docs/types.ts";
import { DEV_DOCS, devDocHref } from "../app/lib/dev-docs.ts";
import { renderMarkdown } from "../app/lib/markdown.ts";

const others = LOCALES.filter((locale) => locale.code !== "en");
const translations = Object.fromEntries(
  await Promise.all(others.map(async (locale) => [locale.code, ((await import(`../app/i18n/docs/${locale.code}.ts`)) as { default: DocsTranslation }).default] as const)),
);

const fences = (markdown: string) => markdown.match(/```[\s\S]*?```/g) ?? [];
const links = (markdown: string) => [...markdown.matchAll(/\]\(([^)\s]+)/g)].map((match) => match[1]).sort();
const ids = (markdown: string) => renderMarkdown(markdown).headings.map((heading) => `${heading.level}:${heading.id}`);
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(",");

/** A /docs translation must line up with English item for item, or it would be dropped. */
function checkDoc(english: DocPage, text: DocText, where: string, issues: string[]) {
  for (const [id, section] of Object.entries(text.sections)) {
    const source = english.sections.find((item) => item.id === id);
    if (!source) { issues.push(`${where}#${id}: no such section in English`); continue; }
    const length = (name: string, a?: unknown[], b?: unknown[]) => {
      if (b && (!a || a.length !== b.length)) issues.push(`${where}#${id}: ${name} needs ${a?.length ?? 0} items, has ${b.length}`);
    };
    length("paragraphs", source.paragraphs, section.paragraphs);
    length("bullets", source.bullets, section.bullets);
    length("steps", source.steps, section.steps);
    length("links", source.links, section.links);
    if (section.table && (!source.table || section.table.head.length !== source.table.head.length || section.table.rows.length !== source.table.rows.length))
      issues.push(`${where}#${id}: table must match English rows and columns`);
    if (section.callout && !source.callout) issues.push(`${where}#${id}: English has no callout`);
    if (section.image && !source.image) issues.push(`${where}#${id}: English has no image`);
  }
}

for (const locale of others) {
  test(`docs translation (${locale.code}) lines up with English`, () => {
    const t = translations[locale.code]!;
    const issues: string[] = [];
    for (const [slug, text] of Object.entries(t.docs)) {
      const english = docsPages.find((page) => page.slug === slug);
      if (!english) issues.push(`docs/${slug}: no such page`);
      else checkDoc(english, text, `${locale.code} docs/${slug}`, issues);
    }
    for (const [slug, text] of Object.entries(t.dev)) {
      const english = DEV_DOCS.find((doc) => doc.slug === slug);
      if (!english) { issues.push(`dev/${slug}: no such article`); continue; }
      const where = `${locale.code} dev/${slug}`;
      if (fences(text.body).join("\n") !== fences(english.body).join("\n")) issues.push(`${where}: code blocks must be exactly as in English`);
      if (links(text.body).join(" ") !== links(english.body).join(" ")) issues.push(`${where}: links must be the same as in English`);
      // Anchors are kept with "## Título {#english-id}", so links into the page still land.
      if (ids(text.body).join(" ") !== ids(english.body).join(" ")) issues.push(`${where}: headings need the English anchors: ${ids(english.body).join(" ")}`);
      if (placeholders(text.description) !== placeholders(english.description)) issues.push(`${where}: description placeholders differ`);
    }
    assert.deepEqual(issues, []);
  });
}

test("every listed docs path is translated in every language", () => {
  const issues: string[] = [];
  for (const path of TRANSLATED_DOC_PATHS) {
    const docSlug = /^\/docs\/([\w-]+)$/.exec(path)?.[1];
    const dev = DEV_DOCS.find((doc) => devDocHref(doc) === path);
    if (!docSlug && !dev) { issues.push(`${path}: not a docs page`); continue; }
    for (const locale of others) {
      const t = translations[locale.code]!;
      if (docSlug ? !t.docs[docSlug] : !t.dev[dev!.slug]) issues.push(`${path}: missing in ${locale.code}`);
    }
  }
  assert.deepEqual(issues, []);
});
