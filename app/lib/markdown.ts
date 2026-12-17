// A small Markdown renderer for blog posts. Everything is escaped and only the tags below are
// produced, so a post can't inject HTML or scripts; links and images accept http(s), relative
// paths, anchors, and mailto only. Mirrored in roint-admin-dashboard/src/lib/markdown.ts (preview);
// only the site maps /app links to the app host (app/lib/hosts.ts).
//
// Blocks: ## / ### / #### headings (# is the post title; a trailing {#id} sets the anchor), paragraphs, - and 1. lists, > quotes,
// ``` code fences (```lang Optional title; JS/TS, Python, shell and JSON are highlighted),
// --- rules, | tables |, and an image on its own line as a figure (![alt](src "caption")).
// Inline: **bold**, *italic*, `code`, [links](url), ~~strike~~.

import { appHref } from "./hosts.ts";

export type Heading = { id: string; text: string; level: 2 | 3 | 4 };
export type Rendered = { html: string; headings: Heading[]; words: number };

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => ESCAPES[char]!);

export function slugify(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

function safeUrl(url: string): string | null {
  const trimmed = url.trim();
  if (/^\/app(?=$|[/?#])/.test(trimmed)) return appHref(trimmed);
  if (/^(https?:\/\/|mailto:)/i.test(trimmed) || /^[/#]/.test(trimmed)) return trimmed;
  return null;
}

function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url) && !/^https?:\/\/([a-z0-9-]+\.)*roint\.network(\/|$)/i.test(url);
}

/** Inline formatting on raw text (escaped here). */
export function inline(text: string): string {
  // Code spans first, so their contents stay literal.
  return text
    .split(/(`[^`]+`)/)
    .map((part) => {
      if (/^`[^`]+`$/.test(part)) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      const links: string[] = [];
      // Links and images are swapped out before escaping, then put back.
      let out = part.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (match, bang: string, label: string, url: string) => {
        const safe = safeUrl(url);
        if (!safe) return label;
        const href = escapeHtml(safe);
        links.push(
          bang
            ? `<img src="${href}" alt="${escapeHtml(label)}" loading="lazy" />`
            : `<a href="${href}"${isExternal(safe) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${formatting(escapeHtml(label))}</a>`,
        );
        return `\u0000${links.length - 1}\u0000`;
      });
      out = formatting(escapeHtml(out));
      return out.replace(/\u0000(\d+)\u0000/g, (_, index: string) => links[Number(index)]!);
    })
    .join("");
}

function formatting(escaped: string): string {
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g, "$1<em>$2</em>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>");
}

// Syntax highlighting: one pass of a per-language token pattern; text between tokens is escaped.
const JS_KEYWORDS = "async|await|break|case|catch|class|const|continue|default|else|export|extends|false|finally|for|from|function|if|import|in|instanceof|let|new|null|of|return|switch|this|throw|true|try|typeof|undefined|var|while";
const PY_KEYWORDS = "and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|if|import|in|is|lambda|None|not|or|pass|raise|return|True|try|while|with|yield";
const SH_KEYWORDS = "if|then|else|fi|for|do|done|while|in|export|echo|curl|jq|shasum|pip|npm|npx|cd|git";
const STRINGS = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`;
const LANGS: Record<string, RegExp> = {
  js: new RegExp(String.raw`(?<c>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<s>${STRINGS}|\`(?:[^\`\\]|\\.)*\`)|(?<k>\b(?:${JS_KEYWORDS})\b)|(?<n>\b\d[\d_.]*n?\b)|(?<f>\b[A-Za-z_$][\w$]*(?=\())`, "g"),
  py: new RegExp(String.raw`(?<c>#[^\n]*)|(?<s>[fb]?${STRINGS})|(?<k>\b(?:${PY_KEYWORDS})\b)|(?<n>\b\d[\d_.]*\b)|(?<f>\b[A-Za-z_]\w*(?=\())`, "g"),
  sh: new RegExp(String.raw`(?<c>(?<=^|\s)#[^\n]*)|(?<s>${STRINGS})|(?<k>(?<=^|[\s|;&(])(?:${SH_KEYWORDS})(?=\s|$))|(?<a>(?<=\s)--?[\w-]+)|(?<n>\b\d+\b)`, "gm"),
  json: new RegExp(String.raw`(?<p>"(?:[^"\\\n]|\\.)*"(?=\s*:))|(?<s>"(?:[^"\\\n]|\\.)*")|(?<k>\b(?:true|false|null)\b)|(?<n>-?\b\d[\d.eE+-]*\b)`, "g"),
};
const ALIASES: Record<string, string> = { js: "js", javascript: "js", ts: "js", typescript: "js", jsx: "js", tsx: "js", py: "py", python: "py", sh: "sh", bash: "sh", shell: "sh", zsh: "sh", json: "json" };

export function highlight(code: string, lang: string): string {
  const pattern = LANGS[ALIASES[lang.toLowerCase()] ?? ""];
  if (!pattern) return escapeHtml(code);
  let out = "", last = 0;
  for (const match of code.matchAll(pattern)) {
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
    if (!kind || !match[0]) continue;
    out += escapeHtml(code.slice(last, match.index)) + `<span class="tk-${kind}">${escapeHtml(match[0])}</span>`;
    last = match.index! + match[0].length;
  }
  return out + escapeHtml(code.slice(last));
}

const plain = (text: string) => text.replace(/[`*_~]/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");

export function renderMarkdown(source: string): Rendered {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const html: string[] = [];
  const headings: Heading[] = [];
  const used = new Map<string, number>();
  let paragraph: string[] = [];
  const words = plain(source.replace(/```[\s\S]*?```/g, " ")).split(/\s+/).filter((word) => /\w/.test(word)).length;

  const flush = () => {
    if (paragraph.length) html.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;

    const fence = /^```\s*([\w+-]*)(?:\s+(.+?))?\s*$/.exec(line);
    if (fence) {
      flush();
      const code: string[] = [];
      for (i += 1; i < lines.length && !/^```\s*$/.test(lines[i]!); i += 1) code.push(lines[i]!);
      const lang = fence[1] ? ` data-lang="${escapeHtml(fence[1])}"` : "";
      const title = fence[2] ? ` data-title="${escapeHtml(fence[2])}"` : "";
      html.push(`<pre${lang}${title}><code>${highlight(code.join("\n"), fence[1] ?? "")}</code></pre>`);
      continue;
    }

    const heading = /^(#{2,4})\s+(.+?)\s*#*$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1]!.length as 2 | 3 | 4;
      // "## Título {#call-the-api}" keeps the English anchor in a translation, so links still land.
      const explicit = /^(.*?)\s*\{#([a-z0-9-]+)\}$/.exec(heading[2]!);
      const source = explicit ? explicit[1]! : heading[2]!;
      const text = plain(source);
      const base = explicit ? explicit[2]! : slugify(text) || "section";
      const seen = used.get(base) ?? 0;
      used.set(base, seen + 1);
      const id = seen ? `${base}-${seen + 1}` : base;
      headings.push({ id, text, level });
      html.push(`<h${level} id="${id}"><a href="#${id}" class="heading-anchor" aria-hidden="true" tabindex="-1">#</a>${inline(source)}</h${level}>`);
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flush();
      html.push("<hr />");
      continue;
    }

    const figure = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/.exec(line);
    if (figure) {
      flush();
      const src = safeUrl(figure[2]!);
      if (src) {
        const caption = figure[3] ? `<figcaption>${inline(figure[3])}</figcaption>` : "";
        html.push(`<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(figure[1]!)}" loading="lazy" />${caption}</figure>`);
      }
      continue;
    }

    if (/^>\s?/.test(line)) {
      flush();
      const quote: string[] = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]!); i += 1) quote.push(lines[i]!.replace(/^>\s?/, ""));
      i -= 1;
      html.push(`<blockquote>${quote.join("\n").split(/\n\s*\n/).map((block) => `<p>${inline(block.replace(/\n/g, " "))}</p>`).join("")}</blockquote>`);
      continue;
    }

    const list = /^(\s*)([-*]|\d+\.)\s+/.exec(line);
    if (list) {
      flush();
      const ordered = /\d/.test(list[2]!);
      const items: string[] = [];
      for (; i < lines.length; i += 1) {
        const item = /^\s*([-*]|\d+\.)\s+(.*)$/.exec(lines[i]!);
        if (item && /\d/.test(item[1]!) === ordered) items.push(item[2]!);
        else if (items.length && /^\s{2,}\S/.test(lines[i]!)) items[items.length - 1] += ` ${lines[i]!.trim()}`;
        else break;
      }
      i -= 1;
      const tag = ordered ? "ol" : "ul";
      html.push(`<${tag}>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</${tag}>`);
      continue;
    }

    if (/^\|.*\|\s*$/.test(line) && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? "")) {
      flush();
      const cells = (row: string) => row.trim().slice(1, -1).split("|").map((cell) => cell.trim());
      const head = cells(line);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && /^\|.*\|\s*$/.test(lines[i]!); i += 1) rows.push(cells(lines[i]!));
      i -= 1;
      html.push(
        `<div class="table-scroll"><table><thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead><tbody>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table></div>`,
      );
      continue;
    }

    if (!line.trim()) flush();
    else paragraph.push(line.trim());
  }
  flush();
  return { html: html.join("\n"), headings, words };
}

/** Minutes to read at 220 words a minute (at least 1). */
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 220));
