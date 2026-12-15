import { DocsShell } from "@/app/components/docs/DocsShell";

/** The API and guides tabs of the docs. */
export default function DevelopersLayout({ children }: LayoutProps<"/[locale]/developers">) {
  return <DocsShell>{children}</DocsShell>;
}
