import assert from "node:assert/strict";
import { test } from "node:test";
import { highlight, inline, readingMinutes, renderMarkdown, slugify } from "../app/lib/markdown.ts";

test("blocks: headings with unique ids, lists, code, quotes, tables, figures", () => {
  const { html, headings } = renderMarkdown(
    [
      "Intro with **bold**, *italic* and `code`.",
      "",
      "## How it works",
      "- one",
      "- two [docs](/docs/quickstart)",
      "",
      "1. first",
      "2. second",
      "",
      "## How it works",
      "```ts",
      "const a = 1 < 2;",
      "```",
      "> quoted",
      "",
      "| A | B |",
      "|---|---|",
      "| 1 | 2 |",
      "",
      '![A node](/brand/node.png "The board")',
    ].join("\n"),
  );
  assert.deepEqual(headings.map((h) => h.id), ["how-it-works", "how-it-works-2"]);
  assert.match(html, /<p>Intro with <strong>bold<\/strong>, <em>italic<\/em> and <code>code<\/code>\.<\/p>/);
  assert.match(html, /<ul><li>one<\/li><li>two <a href="\/docs\/quickstart">docs<\/a><\/li><\/ul>/);
  assert.match(html, /<ol><li>first<\/li><li>second<\/li><\/ol>/);
  assert.match(html, /<pre data-lang="ts"><code><span class="tk-k">const<\/span> a = <span class="tk-n">1<\/span> &lt; <span class="tk-n">2<\/span>;<\/code><\/pre>/);
  assert.match(html, /<blockquote><p>quoted<\/p><\/blockquote>/);
  assert.match(html, /<th>A<\/th>[\s\S]*<td>2<\/td>/);
  assert.match(html, /<figure><img src="\/brand\/node.png" alt="A node" loading="lazy" \/><figcaption>The board<\/figcaption><\/figure>/);
});

test("no HTML or script injection", () => {
  const { html } = renderMarkdown('<script>alert(1)</script>\n\n[x](javascript:alert(1)) ![y](data:image/png;base64,AA) [ok](https://example.com/?a=1&b="2")');
  assert.ok(!html.includes("<script"), "raw HTML is escaped");
  assert.ok(!/href="javascript/i.test(html) && !/src="data:/i.test(html), "unsafe URLs dropped");
  assert.match(html, /href="https:\/\/example.com\/\?a=1&amp;b=&quot;2&quot;" target="_blank" rel="noopener noreferrer"/);
  assert.equal(inline('**<img src=x onerror=alert(1)>**'), "<strong>&lt;img src=x onerror=alert(1)&gt;</strong>");
});

test("internal links stay in the tab; helpers", () => {
  assert.ok(!inline("[x](https://roint.network/explorer)").includes("_blank"));
  assert.equal(slugify("Données & Peaq — v1.3!"), "donnees-peaq-v1-3");
  assert.equal(readingMinutes(50), 1);
  assert.equal(readingMinutes(1100), 5);
});

test("code: titled fences and highlighting stay escaped", () => {
  const { html } = renderMarkdown('```js JavaScript\nconst a = "<script>"; // </code>\n```');
  assert.match(html, /^<pre data-lang="js" data-title="JavaScript"><code>/);
  assert.ok(!html.includes("<script>") && !html.includes("// </code>"), "tokens are escaped");
  assert.match(highlight("x = 1  # n", "python"), /<span class="tk-c"># n<\/span>/);
  assert.equal(highlight("<b>", "unknown"), "&lt;b&gt;");
});

test("a heading can set its own anchor, so translations keep the English ids", () => {
  const { html, headings } = renderMarkdown("## はじめに {#call-the-api}\n\nText");
  assert.deepEqual(headings, [{ id: "call-the-api", text: "はじめに", level: 2 }]);
  assert.match(html, /<h2 id="call-the-api">.*はじめに<\/h2>/);
});
