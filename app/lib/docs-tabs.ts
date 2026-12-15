// Types and the active-tab lookup for the docs navigation. Kept apart from docs-nav.ts so the
// client-side nav doesn't bundle the docs content.

export type NavItem = { title: string; href: string; method?: "get" | "post"; children?: NavItem[] };
export type NavGroup = { title: string; items: NavItem[] };
export type DocsTab = { id: string; title: string; href: string; groups: NavGroup[] };
export type SearchEntry = { title: string; section: string; href: string; text: string; method?: string };

/** The tab a path belongs to (the API reference's per-tag pages included). */
export function activeTab(tabs: DocsTab[], pathname: string): DocsTab {
  const has = (tab: DocsTab) => tab.groups.some((group) => group.items.some((item) => item.href === pathname));
  return tabs.find(has) ?? tabs.find((tab) => tab.id === "api" && pathname.startsWith("/developers/reference")) ?? tabs[0]!;
}
