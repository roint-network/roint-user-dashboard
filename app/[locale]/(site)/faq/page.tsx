import type { Metadata } from "next";
import { Suspense } from "react";
import { faqEntries } from "@/app/components/ManagedProjectContent";
import { GitHubIcon } from "@/app/components/icons";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.meta.faqTitle, description: m.meta.faqDescription, ...(await translatedAlternates("/faq")) };
}

export default async function FaqPage() {
  const m = await getMessages();
  const t = m.faqPage;
  return (
    <main className="site-shell faq-page">
      <section className="night night-hero legal-hero">
        <div className="container">
          <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{m.home.faqEyebrow}</p>
          <h1>{t.title}</h1>
          <p className="lead">{t.lead}</p>
        </div>
      </section>

      <section className="section">
        <div className="container faq-page__grid">
          <Suspense fallback={<Questions faqs={m.faq} withSchema={false} />}>
            <ManagedQuestions />
          </Suspense>
          <aside className="faq-page__more">
            <h2>{t.more}</h2>
            <p>{t.moreLead}</p>
            <a className="button button--brand" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <a className="button button--secondary" href="https://github.com/roint-network" target="_blank" rel="noopener noreferrer"><GitHubIcon /> GitHub ↗</a>
            <Link href="/contact" className="text-link">{m.contact.allWays} →</Link>
          </aside>
        </div>
      </section>
    </main>
  );
}

async function ManagedQuestions() {
  return <Questions faqs={await faqEntries()} />;
}

/** Every question, open-able, with FAQPage structured data built from the same text. */
function Questions({ faqs, withSchema = true }: { faqs: { question: string; answer: string }[]; withSchema?: boolean }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
  };
  return (
    <div>
      {/* Text from our own messages or the admin console; "<" escaped so it can never close the script tag. */}
      {withSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />}
      <div className="faq-list">
        {faqs.map((item, index) => (
          <details className="faq-item" key={`${item.question}-${index}`} id={`q${index + 1}`} open={index === 0}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
