import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/app/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DocsArticle } from "@/app/components/docs/DocsArticle";
import { docsPages, type DocPage } from "../docs-content";
import { docInLanguage, docsMetadata } from "@/app/i18n/docs";
import { getMessages } from "@/app/i18n/server";

type DocsPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return docsPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: DocsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const english = docsPages.find((page) => page.slug === slug);
  if (!english) return {};
  const { page: doc, translated } = await docInLanguage(english);
  return docsMetadata({ title: `${doc.title} | ROInt.network Docs`, description: doc.description, path: `/docs/${doc.slug}`, translated });
}

export default function DocsPage({ params }: DocsPageProps) {
  return (
    <Suspense fallback={<p className="dx-loading" role="status">Loading…</p>}>
      <DocsPageContent params={params} />
    </Suspense>
  );
}

/** The page as Markdown, for "Copy Markdown". */
function toMarkdown(doc: DocPage): string {
  return doc.sections
    .map((section) => [
      `## ${section.title}`,
      ...(section.steps?.map((step) => `${step.number}. **${step.title}**: ${step.detail}`) ?? []),
      ...(section.paragraphs ?? []),
      ...(section.table ? [[section.table.head, section.table.head.map(() => "---"), ...section.table.rows].map((row) => `| ${row.join(" | ")} |`).join("\n")] : []),
      ...(section.bullets ? [section.bullets.map((bullet) => `- ${bullet}`).join("\n")] : []),
      ...(section.code ? [`\`\`\`\n${section.code}\n\`\`\``] : []),
      ...(section.callout ? [`> ${section.callout}`] : []),
      ...(section.links?.map((link) => `[${link.label}](https://roint.network${link.href})`) ?? []),
    ].join("\n\n"))
    .join("\n\n");
}

async function DocsPageContent({ params }: DocsPageProps) {
  const { slug } = await params;
  const english = docsPages.find((page) => page.slug === slug);
  if (!english) notFound();
  const [{ page: doc, source }, messages] = await Promise.all([docInLanguage(english), getMessages()]);
  const copy = messages.docs.copy;

  return (
    <DocsArticle
      href={`/docs/${doc.slug}`}
      title={doc.title}
      description={doc.description}
      badge={doc.status}
      headings={doc.sections.map((section) => ({ id: section.id, text: section.title, level: 2 as const }))}
      markdown={toMarkdown(doc)}
      source={source}
    >
      <div className="prose dx-prose">
        {doc.sections.map((section) => (
          <section key={section.id}>
            <h2 id={section.id}>
              <a href={`#${section.id}`} className="heading-anchor" aria-hidden="true" tabIndex={-1}>#</a>
              {section.title}
            </h2>
            {section.image && (
              <figure className="research-path-figure">
                <Image src={section.image.src} alt={section.image.alt} width={1200} height={760} loading="eager" className="h-auto w-full rounded-xl border border-line bg-canvas" />
                <figcaption>{section.image.caption}</figcaption>
              </figure>
            )}
            {section.steps && (
              <ol className="research-path-steps">
                {section.steps.map((step) => (
                  <li key={step.number}>
                    <span>{step.number}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {section.paragraphs?.map((paragraph, index) => <p key={`${section.id}-p-${index}`}>{paragraph}</p>)}
            {section.table && (
              <div className="table-wrap">
                <table>
                  <thead><tr>{section.table.head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead>
                  <tbody>
                    {section.table.rows.map((row, index) => (
                      <tr key={`${section.id}-r-${index}`}>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {section.bullets && (
              <ul>
                {section.bullets.map((bullet, index) => <li key={`${section.id}-b-${index}`}>{bullet}</li>)}
              </ul>
            )}
            {section.code && (
              <div className="code">
                <div className="code__head"><span>{section.codeLabel ?? "Shell"}</span><button type="button" className="code__copy" data-copy aria-label={copy}>{copy}</button></div>
                <pre><code>{section.code}</code></pre>
              </div>
            )}
            {section.callout && (
              <blockquote className="callout" data-kind="note"><p>{section.callout}</p></blockquote>
            )}
            {section.links && (
              <div className="button-row dx-links">
                {section.links.map((link, index) => (
                  <Link key={link.href} href={link.href} className={index === 0 ? "button button--primary button--small" : "button button--secondary button--small"}>
                    {link.label} →
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </DocsArticle>
  );
}
