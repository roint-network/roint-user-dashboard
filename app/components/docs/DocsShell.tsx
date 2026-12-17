import type { ReactNode } from "react";
import { DocsEnhancer } from "@/app/components/docs/DocsEnhancer";
import { DocsNav } from "@/app/components/docs/DocsNav";
import { docsLabels } from "@/app/i18n/docs";
import { docsTabs, searchIndex } from "@/app/lib/docs-nav";

/** The one docs site around /docs and /developers: tabs, sidebar, search, and code-block behaviour. */
export async function DocsShell({ children }: { children: ReactNode }) {
  const labels = await docsLabels();
  return (
    <main className="site-shell dx">
      <DocsNav tabs={docsTabs(labels)} index={searchIndex()} />
      <div className="dx__main">{children}</div>
      <DocsEnhancer />
    </main>
  );
}
