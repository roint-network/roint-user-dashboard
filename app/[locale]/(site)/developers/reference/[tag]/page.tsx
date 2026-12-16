import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DocsArticle } from "@/app/components/docs/DocsArticle";
import { OperationSection } from "@/app/components/developers/Reference";
import { referenceGroups } from "@/app/lib/docs-nav";
import { inline } from "@/app/lib/markdown";
import { pageMetadata } from "@/app/lib/site-metadata";

type Props = PageProps<"/[locale]/developers/reference/[tag]">;

export function generateStaticParams() {
  return referenceGroups().map(({ slug }) => ({ tag: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const group = referenceGroups().find((item) => item.slug === tag);
  if (!group) return {};
  const summaries = group.operations.map((op) => op.summary).join(", ");
  return pageMetadata({
    title: `${group.title} API | ROInt developer docs`,
    // Kept within what search results show (about 160 characters).
    description: `${summaries.length > 100 ? `${summaries.slice(0, summaries.lastIndexOf(",", 100))} and more` : summaries}. Parameters, response fields, code samples, and live requests.`,
    path: `/developers/reference/${group.slug}`,
  });
}

export default function ReferenceTagPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="dx-loading" role="status">Loading…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { tag } = await params;
  const group = referenceGroups().find((item) => item.slug === tag);
  if (!group) notFound();
  return (
    <DocsArticle
      href={`/developers/reference/${group.slug}`}
      title={group.title}
      // The intro is trusted, static text from docs-nav.ts; inline() escapes it and renders its links.
      description={<span className="dx-intro" dangerouslySetInnerHTML={{ __html: inline(group.intro) }} />}
      wide
    >
      <ul className="dx-oplist" aria-label="Endpoints on this page">
        {group.operations.map((op) => (
          <li key={op.id}>
            <a href={`#${op.id}`}>
              <span className="dx-method" data-method={op.method}>{op.method.toUpperCase()}</span>
              <code>/v1{op.path === "/" ? "" : op.path}</code>
            </a>
          </li>
        ))}
      </ul>
      {group.operations.map((op) => <OperationSection key={op.id} op={op} />)}
    </DocsArticle>
  );
}
