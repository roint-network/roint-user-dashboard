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
const copyButton = `<button type="button" class="code__copy" data-copy aria-label="Copy code">Copy</button>`;

function tabs(run: string): string {
  const blocks = [...run.matchAll(new RegExp(PRE.source, "g"))];
  const buttons = blocks.map((block, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${block[2]}</button>`).join("");
  const panels = blocks.map((block, i) => `<pre data-panel="${i}" data-lang="${block[1]}"${i ? " hidden" : ""}><code>${block[3]}</code></pre>`).join("");
  return `<div class="code" data-tabs><div class="code__head"><div class="code__tabs" role="tablist">${buttons}</div>${copyButton}</div>${panels}</div>\n`;
}

export function docHtml(html: string): string {
  return html
    .replace(RUN, tabs)
    .replace(new RegExp(PRE.source, "g"), (_, lang: string | undefined, title: string | undefined, code: string) => {
      const label = title ?? LANG_LABELS[lang ?? ""] ?? lang ?? "";
      return `<div class="code"><div class="code__head"><span>${label}</span>${copyButton}</div><pre data-lang="${lang ?? ""}"><code>${code}</code></pre></div>`;
    })
    .replace(/<blockquote><p><strong>(Note|Tip|Warning):<\/strong>/g, (_, kind: string) => `<blockquote class="callout" data-kind="${kind.toLowerCase()}"><p><strong>${kind}:</strong>`);
}

/** Markdown → docs HTML, plus its headings (for "On this page"). */
export function renderDoc(markdown: string) {
  const { html, headings } = renderMarkdown(markdown);
  return { html: docHtml(html), headings };
}
