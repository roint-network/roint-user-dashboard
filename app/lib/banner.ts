// Which illustration a blog banner shows, and how its title wraps (app/components/blog/PostBanner.tsx).
// The illustration follows the post's tags (e.g. "wallet", "testnet", "api"), then its section.

export type Motif = "wallet" | "chain" | "node" | "product" | "signal" | "ai" | "api" | "proof" | "news" | "rewards";

const RULES: [Motif, RegExp][] = [
  ["wallet", /\b(wallet|metamask)\b/],
  ["product", /\b(demo|product|tour|walkthrough)\b/],
  ["rewards", /\b(rewards?|troint|claims?)\b/],
  ["proof", /\b(merkle|proofs?|data integrity)\b/],
  ["news", /\b(announcement|launch|release)\b/],
  ["ai", /\b(ai|model|models|anomaly|machine learning)\b/],
  ["api", /\b(api|openapi|sdk|developers?)\b/],
  ["node", /\b(esp32|hardware|firmware|node)\b/],
  ["signal", /\b(sensors?|mq-135|mq-3|calibration|data quality)\b/],
  ["chain", /\b(testnet|agung|peaq|chain)\b/],
];
const BY_CATEGORY: Record<string, Motif> = { news: "news", product: "product", research: "signal", engineering: "proof", guides: "node", community: "news" };

export function bannerMotif(post: { slug: string; category: string; tags: string[] }): Motif {
  const text = [...post.tags, post.slug.replace(/-/g, " ")].join(" ").toLowerCase();
  return RULES.find(([, re]) => re.test(text))?.[0] ?? BY_CATEGORY[post.category] ?? "news";
}

function greedy(words: string[], width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Splits a title into at most `max` lines of at most `width` characters, balanced so the last
 * line isn't a lone word (the last line is ellipsized when the title doesn't fit).
 */
export function wrapTitle(title: string, width = 30, max = 3): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  let lines = greedy(words, width);
  if (lines.length > 1 && lines.length <= max) {
    // The narrowest width that still needs no more lines.
    for (let narrower = width - 1; narrower >= Math.max(...words.map((word) => word.length)); narrower--) {
      const tried = greedy(words, narrower);
      if (tried.length > lines.length) break;
      lines = tried;
    }
  }
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  kept[max - 1] = `${kept[max - 1]!.replace(/[\s,.:;–-]+$/, "")}…`;
  return kept;
}
