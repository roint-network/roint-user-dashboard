// The shape of a docs translation. Text only: code, links, images and anchors come from the
// English source (docs-content.ts, dev-docs.ts), and anything missing falls back to English.

/** One section of a /docs page, by its English section id. Arrays must match English item for item. */
export type DocSectionText = {
  title?: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: { title: string; detail: string }[];
  /** Button labels, in the English order. */
  links?: string[];
  table?: { head: string[]; rows: string[][] };
  callout?: string;
  codeLabel?: string;
  image?: { alt: string; caption: string };
};

export type DocText = { title: string; description: string; sections: Record<string, DocSectionText> };

/**
 * A /developers article. The body is the whole Markdown, translated: code fences stay exactly as
 * in English, and every ## heading ends with {#its-english-id} so links into the page still work.
 */
export type DevDocText = { title: string; description: string; body: string };

export type DocsTranslation = { docs: Record<string, DocText>; dev: Record<string, DevDocText> };
