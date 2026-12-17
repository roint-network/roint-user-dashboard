import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DocsArticle } from "@/app/components/docs/DocsArticle";
import { devDocInLanguage, docsMetadata } from "@/app/i18n/docs";
import { DEV_DOCS, devDocHref } from "@/app/lib/dev-docs";

type Props = PageProps<"/[locale]/developers/guides/[slug]">;

const guides = DEV_DOCS.filter((doc) => doc.section === "guides");

export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const english = guides.find((item) => item.slug === slug);
  if (!english) return {};
  const { doc, translated } = await devDocInLanguage(english, devDocHref(english));
  return docsMetadata({ title: `${doc.title} | ROInt developer guides`, description: doc.description, path: devDocHref(doc), translated });
}

export default function GuidePage({ params }: Props) {
  return (
    <Suspense fallback={<p className="dx-loading" role="status">Loading…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const english = guides.find((item) => item.slug === slug);
  if (!english) notFound();
  const { doc, html, headings, source } = await devDocInLanguage(english, devDocHref(english));
  return <DocsArticle href={devDocHref(doc)} title={doc.title} description={doc.description} html={html} headings={headings} markdown={doc.body} source={source} />;
}
