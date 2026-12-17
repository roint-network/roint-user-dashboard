// Turns rendered Markdown (app/lib/markdown.ts) into developer-docs HTML: each code block gets
// a header with its language and a Copy button, runs of titled fences become one block with
// language tabs, and "> **Note:**" / "> **Tip:**" / "> **Warning:**" quotes become callouts.
// It only rewrites markup the renderer produced (code inside is already escaped).
// DocsEnhancer (client) handles the Copy and tab clicks.

import { renderMarkdown } from "@/app/lib/markdown";

const LANG_LABELS: Record<string, string> = { bash: "Shell", sh: "Shell", shell: "Shell", js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", py: "Python", python: "Python", json: "JSON", text: "Text" };

// Code never contains "</code></pre>" (it is escaped), so a block can't run past its own end.
const BODY = String.raw`((?:(?!<\/code><\/pre>)[\s\S])*)`;
const PRE = new RegExp(String.raw`<pre(?: data-lang="([^"]*)")?(?: data-title="([^"]*)")?><code>${BODY}<\/code><\/pre>`);
const RUN = new RegExp(String.raw`(?:<pre data-lang="[^"]*" data-title="[^"]*"><code>${BODY}<\/code><\/pre>\n?){2,}`, "g");
const copyButton = (label: string) => `<button type="button" class="code__copy" data-copy aria-label="${label}">${label}</button>`;

function tabs(run: string, copy: string): string {
  const blocks = [...run.matchAll(new RegExp(PRE.source, "g"))];
  const buttons = blocks.map((block, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${block[2]}</button>`).join("");
  const panels = blocks.map((block, i) => `<pre data-panel="${i}" data-lang="${block[1]}"${i ? " hidden" : ""}><code>${block[3]}</code></pre>`).join("");
  return `<div class="code" data-tabs><div class="code__head"><div class="code__tabs" role="tablist">${buttons}</div>${copyButton(copy)}</div>${panels}</div>\n`;
}

/** Words in the page's language: callout labels ("> **Nota:**") by kind, and the Copy button. */
export type DocWords = { callouts: Record<"Note" | "Tip" | "Warning", string>; copy: string };
const ENGLISH: DocWords = { callouts: { Note: "Note", Tip: "Tip", Warning: "Warning" }, copy: "Copy" };
const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function docHtml(html: string, words: DocWords = ENGLISH): string {
  const kinds = new Map(Object.entries(words.callouts).flatMap(([kind, label]) => [[kind, kind], [label, kind]] as const));
  // nosemgrep: detect-non-literal-regexp -- labels come from our own message files and are escaped
  const callout = new RegExp(`<blockquote><p><strong>(${[...kinds.keys()].map(escapeRe).join("|")}):</strong>`, "g");
  return html
    .replace(RUN, (run: string) => tabs(run, words.copy))
    .replace(new RegExp(PRE.source, "g"), (_, lang: string | undefined, title: string | undefined, code: string) => {
      const label = title ?? LANG_LABELS[lang ?? ""] ?? lang ?? "";
      return `<div class="code"><div class="code__head"><span>${label}</span>${copyButton(words.copy)}</div><pre data-lang="${lang ?? ""}"><code>${code}</code></pre></div>`;
    })
    .replace(callout, (_, label: string) => `<blockquote class="callout" data-kind="${kinds.get(label)!.toLowerCase()}"><p><strong>${label}:</strong>`);
}

/** Markdown → docs HTML, plus its headings (for "On this page"). */
export function renderDoc(markdown: string, words?: DocWords) {
  const { html, headings } = renderMarkdown(markdown);
  return { html: docHtml(html, words), headings };
}
