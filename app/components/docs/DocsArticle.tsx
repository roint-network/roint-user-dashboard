import Link from "@/app/i18n/Link";
import type { ReactNode } from "react";
import { CopyMarkdown } from "@/app/components/docs/CopyMarkdown";
import { DocsToc } from "@/app/components/docs/DocsToc";
import { OpenFeedbackButton } from "@/app/components/engage/OpenFeedbackButton";
import { neighbours } from "@/app/lib/docs-nav";
import type { Heading } from "@/app/lib/markdown";

/** One docs page: breadcrumbs, title, content, "On this page", and previous/next across the whole docs. */
export function DocsArticle({ href, title, description, badge, html, headings = [], markdown, children, wide = false }: {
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
  const { previous, next, tab, group } = neighbours(href);
  return (
    <div className="dx-page" data-wide={wide || undefined}>
      <article className="dx-article">
        <div className="dx-topline">
          <nav className="dx-crumbs" aria-label="Breadcrumb">
            <span>{tab}</span>
            {group && group !== tab && <><span aria-hidden="true">/</span><span>{group}</span></>}
          </nav>
          {markdown && <CopyMarkdown markdown={`# ${title}\n\n${typeof description === "string" ? `${description}\n\n` : ""}${markdown}`} />}
        </div>
        <header className="dx-head">
          {badge && <span className="dx-badge">{badge}</span>}
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </header>
        {html && <div className="prose dx-prose" dangerouslySetInnerHTML={{ __html: html }} />}
        {children}
        <footer className="dx-foot">
          {/* "Edit on GitHub" returns once the site repository is public. */}
          <OpenFeedbackButton className="dx-foot__button">Report a problem with this page</OpenFeedbackButton>
        </footer>
        {(previous || next) && (
          <nav className="dx-pager" aria-label="Previous and next page">
            {previous ? <Link href={previous.href} rel="prev"><small>← Previous</small><span>{previous.title}</span></Link> : <span />}
            {next ? <Link href={next.href} rel="next" className="dx-pager__next"><small>Next →</small><span>{next.title}</span></Link> : <span />}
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
