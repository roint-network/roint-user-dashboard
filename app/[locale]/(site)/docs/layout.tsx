import { DocsShell } from "@/app/components/docs/DocsShell";

/** The project tabs of the docs (Start here, Build a node, Data, Research). */
export default function DocsLayout({ children }: LayoutProps<"/[locale]/docs">) {
  return <DocsShell>{children}</DocsShell>;
}
