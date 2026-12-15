import type { ReactNode } from "react";
import { DocsEnhancer } from "@/app/components/docs/DocsEnhancer";
import { DocsNav } from "@/app/components/docs/DocsNav";
import { docsTabs, searchIndex } from "@/app/lib/docs-nav";

/** The one docs site around /docs and /developers: tabs, sidebar, search, and code-block behaviour. */
export function DocsShell({ children }: { children: ReactNode }) {
  return (
    <main className="site-shell dx">
      <DocsNav tabs={docsTabs()} index={searchIndex()} />
      <div className="dx__main">{children}</div>
      <DocsEnhancer />
    </main>
  );
}
