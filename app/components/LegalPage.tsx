import type { ReactNode } from "react";
import Link from "@/app/i18n/Link";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Layout shared by the privacy policy and the terms: a dark header, the key points, contents, then the text. */
export function LegalPage({ eyebrow, title, updated, intro, summary, sections, other }: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: ReactNode;
  summary: string[];
  sections: LegalSection[];
  other: { href: string; label: string };
}) {
  return (
    <main className="site-shell legal">
      <section className="night night-hero legal-hero">
        <div className="container">
          <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lead">{intro}</p>
          <p className="legal-hero__meta">Last updated {updated}</p>
        </div>
      </section>

      <div className="container legal-layout">
        <nav className="legal-toc" aria-label="On this page">
          <p>On this page</p>
          <ol>
            {sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}
          </ol>
          <Link href={other.href} className="text-link">{other.label} →</Link>
        </nav>

        <article className="legal-body">
          <aside className="legal-summary" aria-labelledby="summary">
            <h2 id="summary">The short version</h2>
            <ul>{summary.map((item) => <li key={item}>{item}</li>)}</ul>
            <p>This summary helps you read the document; the full text below is what applies.</p>
          </aside>

          {sections.map((section, index) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}><span>{index + 1}.</span> {section.title}</h2>
              {section.body}
            </section>
          ))}

          <footer className="legal-foot">
            <p>Questions about this document? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
            <p>Translations of the site are for convenience. For this document, the English text applies.</p>
          </footer>
        </article>
      </div>
    </main>
  );
}
