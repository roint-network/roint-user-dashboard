// Settings → SEO "hidden" paths, matched the way robots.txt reads them. Kept free of page data so
// the proxy (every request) can use it cheaply.

import { stripLocale } from "../i18n/config.ts";

/**
 * Whether a path is kept out of search results by Settings → SEO (robots.txt style: a prefix,
 * with * matching anything). A language version follows its English page: "/about" covers "/fr/about".
 */
export function isHiddenFromSearch(path: string, patterns: string[]): boolean {
  const candidates = new Set([path, stripLocale(path)]);
  return patterns.some((pattern) => {
    // nosemgrep: detect-non-literal-regexp -- admin-set patterns, escaped; only * becomes .*
    const re = new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}`);
    return [...candidates].some((candidate) => re.test(candidate));
  });
}
