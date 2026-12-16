import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BrainIcon, ChainIcon, FlaskIcon, SensorIcon } from "@/app/components/icons";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getLocale, getMessages } from "@/app/i18n/server";
import { localizePath } from "@/app/i18n/config";
import { JsonLd } from "@/app/components/JsonLd";
import { SITE_URL } from "@/app/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).whitepaperPage;
  return { title: t.title, description: t.description, ...(await translatedAlternates("/whitepaper")) };
}

// Text comes from the messages (by position); links and icons stay here.
const READ: { href: string; icon: ReactNode }[] = [
  { href: "/docs/research-questions", icon: <FlaskIcon /> },
  { href: "/docs/research-protocols", icon: <SensorIcon /> },
  { href: "/docs/ai-ml", icon: <BrainIcon /> },
  { href: "/docs/provenance", icon: <ChainIcon /> },
];

export default async function WhitepaperPage() {
  const [t, locale] = await Promise.all([getMessages().then((m) => m.whitepaperPage), getLocale()]);
  const article = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: t.title.split(" | ")[0],
    abstract: t.description,
    url: `${SITE_URL}${localizePath("/whitepaper", locale)}`,
    inLanguage: locale,
    version: t.pill.match(/\d+(\.\d+)+/)?.[0],
    about: ["Machine olfaction", "Electronic nose", "Gas sensor arrays", "Open science"],
    author: { "@type": "Organization", name: "ROInt", url: SITE_URL },
    publisher: { "@type": "Organization", name: "ROInt", url: SITE_URL },
    isAccessibleForFree: true,
  };
  return (
    <main className="site-shell about">
      <JsonLd data={article} />
      <section className="night night-hero">
        <div className="container">
          <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.pill}</p>
          <h1>{t.heading} <span className="gradient-text">{t.headingAccent}</span>{t.headingEnd}</h1>
          <p className="lead">{t.lead}</p>
          <div className="button-row">
            <Link href="/docs/research-questions" className="button button--brand">{t.readQuestions}</Link>
            <Link href="/intelligence" className="button button--secondary">{t.seeAi}</Link>
          </div>
          <dl className="night-facts" aria-label={t.factsLabel}>
            {t.facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section" aria-labelledby="question">
        <div className="container about-story">
          <h2 id="question">{t.questionTitle}</h2>
          <div>
            <p className="about-story__lead">{t.question}</p>
            <p>{t.questionText}</p>
            <p>{t.questionNote}</p>
          </div>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="status">
        <div className="container">
          <div className="section-title">
            <h2 id="status">{t.statusTitle}</h2>
          </div>
          <div className="wp-status">
            <div>
              <h3><i className="wp-status__dot" data-kind="built" aria-hidden="true" />{t.builtTitle}</h3>
              <ul>{t.built.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div>
              <h3><i className="wp-status__dot" data-kind="open" aria-hidden="true" />{t.openTitle}</h3>
              <ul>{t.open.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="plan">
        <div className="container">
          <div className="section-title">
            <h2 id="plan">{t.planTitle}</h2>
            <p>{t.planLead}</p>
          </div>
          <ol className="num-cards wp-plan">
            {t.questions.map((question, index) => (
              <li key={question.title}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{question.title}</h3>
                <p>{question.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="hardware">
        <div className="container about-story">
          <h2 id="hardware">{t.hardwareTitle}</h2>
          <div>
            <p className="about-story__lead">{t.hardwareLead}</p>
            {t.hardware.map((item) => <p key={item.label}><b>{item.label}</b> {item.text}</p>)}
            <p><Link href="/docs/hardware" className="text-link">{t.hardwareGuide}</Link></p>
          </div>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="read">
        <div className="container">
          <div className="section-title">
            <h2 id="read">{t.readTitle}</h2>
          </div>
          <div className="link-cards">
            {t.read.map((item, index) => (
              <Link key={READ[index]!.href} href={READ[index]!.href} className="link-card">
                <span className="icon-tile">{READ[index]!.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
                <span className="link-card__arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
