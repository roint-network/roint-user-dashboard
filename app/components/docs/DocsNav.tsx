"use client";

import Link from "@/app/i18n/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DocsSearch } from "@/app/components/docs/DocsSearch";
import { useMessages } from "@/app/i18n/client";
import { format, stripLocale } from "@/app/i18n/config";
import { activeTab, type DocsTab, type SearchEntry } from "@/app/lib/docs-tabs";

const SearchIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;

/** The docs' tab bar, the active tab's sidebar (a drawer on small screens), and ⌘K search. */
export function DocsNav({ tabs, index }: { tabs: DocsTab[]; index: SearchEntry[] }) {
  // Compare without the language prefix: /fr/docs/quickstart is /docs/quickstart.
  const pathname = stripLocale(usePathname());
  const tab = activeTab(tabs, pathname);
  // The drawer is open for the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const [searching, setSearching] = useState(false);
  const t = useMessages()?.docs;
  const current = tab.groups.flatMap((group) => group.items).find((item) => item.href === pathname);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="dx-tabs">
        <nav className="dx-tabs__list" aria-label={t?.sections ?? "Docs sections"}>
          {tabs.map((item) => (
            <Link key={item.id} href={item.href} aria-current={item.id === tab.id ? "true" : undefined}>{item.title}</Link>
          ))}
        </nav>
        <button type="button" className="dx-search-button" onClick={() => setSearching(true)}>
          <SearchIcon />
          <span>{t?.searchDocs ?? "Search docs"}</span>
          <kbd>⌘K</kbd>
        </button>
      </div>

      <div className="dx-mobilebar">
        <button type="button" className="dx-mobilebar__menu" aria-expanded={open} aria-controls="dx-side" onClick={() => setOpenOn(open ? null : pathname)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          <span>{current?.title ?? tab.title}</span>
        </button>
        <button type="button" className="dx-mobilebar__search" aria-label={t?.searchTheDocs ?? "Search the docs"} onClick={() => setSearching(true)}><SearchIcon /></button>
      </div>

      <aside id="dx-side" className="dx-side" data-open={open || undefined} aria-label={format(t?.pages ?? "{tab} pages", { tab: tab.title })}>
        <div className="dx-side__inner">
          {tab.groups.map((group) => (
            <nav key={group.title} className="dx-nav" aria-label={group.title}>
              <p className="dx-nav__title">{group.title}</p>
              <ul>
                {group.items.map((item) => {
                  const expanded = item.children && pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link href={item.href} aria-current={item.href === pathname ? "page" : undefined}>
                        {item.title}
                        {item.children && <span className="dx-nav__count">{item.children.length}</span>}
                      </Link>
                      {expanded && (
                        <ul className="dx-nav__children">
                          {item.children!.map((child) => (
                            <li key={child.href}>
                              <Link href={child.href}>
                                <span className="dx-method" data-method={child.method}>{child.method === "post" ? "POST" : "GET"}</span>
                                <span>{child.title}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          ))}
          {tab.id === "api" && (
            <div className="dx-side__links">
              <a href="/v1/openapi.json" target="_blank" rel="noopener noreferrer">{t?.openApiSpec ?? "OpenAPI 3.1 spec"} ↗</a>
              <Link href="/app/api">{t?.getApiKey ?? "Get an API key"}</Link>
            </div>
          )}
          <nav className="dx-side__tabs" aria-label={t?.otherSections ?? "Other docs sections"}>
            {tabs.filter((item) => item.id !== tab.id).map((item) => <Link key={item.id} href={item.href}>{item.title}</Link>)}
          </nav>
        </div>
      </aside>
      {open && <button type="button" className="dx-scrim" aria-label="Close menu" onClick={() => setOpenOn(null)} />}
      {searching && <DocsSearch index={index} onClose={() => setSearching(false)} />}
    </>
  );
}
