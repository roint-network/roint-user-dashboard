"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { localizePath } from "@/app/i18n/config";
import { useLocale } from "@/app/i18n/client";
import type { SearchEntry } from "@/app/lib/docs-tabs";

function score(entry: SearchEntry, terms: string[]): number {
  const title = entry.title.toLowerCase();
  const all = `${title} ${entry.section.toLowerCase()} ${entry.text.toLowerCase()}`;
  if (!terms.every((term) => all.includes(term))) return 0;
  const phrase = terms.join(" ");
  return (title.startsWith(phrase) ? 8 : 0) + (title.includes(phrase) ? 4 : 0) + terms.filter((term) => title.includes(term)).length * 2 + (entry.method ? 0 : 1);
}

/** ⌘K search over every docs page, section heading, and API endpoint. */
export function DocsSearch({ index, onClose }: { index: SearchEntry[]; onClose: () => void }) {
  const router = useRouter();
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return index.filter((entry) => !entry.href.includes("#")).slice(0, 8);
    return index
      .map((entry) => ({ entry, rank: score(entry, terms) }))
      .filter((item) => item.rank > 0)
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 12)
      .map((item) => item.entry);
  }, [index, query]);

  useEffect(() => {
    input.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    onClose();
    router.push(localizePath(entry.href, locale));
  };

  return (
    <div className="dx-search" role="dialog" aria-modal="true" aria-label="Search the developer docs" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="dx-search__panel">
        <div className="dx-search__field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            ref={input}
            value={query}
            placeholder="Search guides, concepts, and endpoints"
            aria-label="Search"
            aria-controls="dx-search-results"
            aria-activedescendant={results[selected] ? `dx-result-${selected}` : undefined}
            onChange={(event) => { setQuery(event.target.value); setSelected(0); }}
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
              else if (event.key === "ArrowDown") { event.preventDefault(); setSelected((value) => Math.min(value + 1, results.length - 1)); }
              else if (event.key === "ArrowUp") { event.preventDefault(); setSelected((value) => Math.max(value - 1, 0)); }
              else if (event.key === "Enter") go(results[selected]);
            }}
          />
          <kbd>esc</kbd>
        </div>
        {results.length === 0 ? (
          <p className="dx-search__empty">No results for “{query}”. Try an endpoint path like <code>/uploads</code> or a word like “proof”.</p>
        ) : (
          <ul ref={list} id="dx-search-results" role="listbox" className="dx-search__results">
            {results.map((entry, i) => (
              <li key={entry.href} id={`dx-result-${i}`} role="option" aria-selected={i === selected} onMouseEnter={() => setSelected(i)} onClick={() => go(entry)}>
                {entry.method && <span className="dx-method" data-method={entry.method.toLowerCase()}>{entry.method}</span>}
                <span className="dx-search__text">
                  <b>{entry.title}</b>
                  <small>{entry.section}{entry.text && !entry.method ? ` · ${entry.text}` : entry.method ? ` · ${entry.text.split(" ")[0]}` : ""}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="dx-search__hint"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>↵</kbd> to open</p>
      </div>
    </div>
  );
}
