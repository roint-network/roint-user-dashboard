import Link from "@/app/i18n/Link";
import type { ReactNode } from "react";
import { CopyMarkdown } from "@/app/components/docs/CopyMarkdown";
import { DocsToc } from "@/app/components/docs/DocsToc";
import { OpenFeedbackButton } from "@/app/components/engage/OpenFeedbackButton";
import { JsonLd } from "@/app/components/JsonLd";
import { SITE_URL } from "@/app/lib/site-metadata";
import { neighbours } from "@/app/lib/docs-nav";
import { docsLabels } from "@/app/i18n/docs";
import type { Heading } from "@/app/lib/markdown";

/** One docs page: breadcrumbs, title, content, "On this page", and previous/next across the whole docs. */
const SOURCE_REPO = "https://github.com/roint-network/roint-user-dashboard/blob/main";

/** TechArticle and breadcrumb structured data: search results can show "ROInt.network › API › Datasets". */
function docsSchema(href: string, title: string, description: string | null, tab: string, tabHref: string) {
  const crumbs = [{ name: "ROInt.network", url: SITE_URL }, { name: tab, url: `${SITE_URL}${tabHref}` }, { name: title, url: `${SITE_URL}${href}` }]
    .filter((crumb, index, all) => index === 0 || crumb.url !== all[index - 1]!.url);
  return [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: title,
      ...(description ? { description } : {}),
      url: `${SITE_URL}${href}`,
      inLanguage: "en",
      isAccessibleForFree: true,
      publisher: { "@type": "Organization", name: "ROInt", url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/roint-icon-512.png` } },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: crumb.url })),
    },
  ];
}

export async function DocsArticle({ href, title, description, badge, html, headings = [], markdown, source, children, wide = false }: {
  href: string;
  title: string;
  /** The lead under the title: text, or rich content (no Copy Markdown then). */
  description: ReactNode;
  badge?: string;
  html?: string;
  headings?: Heading[];
  /** The page as Markdown, for "Copy Markdown". */
  markdown?: string;
  /** The file this page is written in, for "Edit this page". */
  source?: string;
  children?: ReactNode;
  wide?: boolean;
}) {
  const labels = await docsLabels();
  const t = labels.ui;
  const { previous, next, tab, tabHref, group } = neighbours(href, labels);
  return (
    <div className="dx-page" data-wide={wide || undefined}>
      <JsonLd data={docsSchema(href, title, typeof description === "string" ? description : null, tab, tabHref)} />
      <article className="dx-article">
        <div className="dx-topline">
          <nav className="dx-crumbs" aria-label="Breadcrumb">
            <span>{tab}</span>
            {group && group !== tab && <><span aria-hidden="true">/</span><span>{group}</span></>}
          </nav>
          {markdown && <CopyMarkdown markdown={`# ${title}\n\n${typeof description === "string" ? `${description}\n\n` : ""}${markdown}`} />}
        </div>
        <header className="dx-head">
          {badge && <span className="dx-badge">{t.status[badge as keyof typeof t.status] ?? badge}</span>}
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </header>
        {html && <div className="prose dx-prose" dangerouslySetInnerHTML={{ __html: html }} />}
        {children}
        <footer className="dx-foot">
          <OpenFeedbackButton className="dx-foot__button">{t.reportProblem}</OpenFeedbackButton>
          {source && <a href={`${SOURCE_REPO}/${source.split("/").map(encodeURIComponent).join("/")}`} target="_blank" rel="noopener noreferrer">{t.editOnGitHub} ↗</a>}
        </footer>
        {(previous || next) && (
          <nav className="dx-pager" aria-label={t.pager}>
            {previous ? <Link href={previous.href} rel="prev"><small>← {t.previous}</small><span>{previous.title}</span></Link> : <span />}
            {next ? <Link href={next.href} rel="next" className="dx-pager__next"><small>{t.next} →</small><span>{next.title}</span></Link> : <span />}
          </nav>
        )}
      </article>
      {!wide && (
        <aside className="dx-aside">
          <DocsToc headings={headings} />
        </aside>
      )}
    </div>
  );
}
