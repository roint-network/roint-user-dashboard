import { HeroSky } from "@/app/components/HeroSky";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LatestPosts } from "@/app/components/blog/BlogIndex";
import { GetInvolved } from "@/app/components/engage/GetInvolved";
import { HeroFlow } from "@/app/components/HeroFlow";
import { GlobalPulse } from "@/app/components/explorer/GlobalPulse";
import { WhyRoint } from "@/app/components/WhyRoint";
import { ManagedFaqs, ManagedProjectStatus, ProjectStatusGrid } from "@/app/components/ManagedProjectContent";
import Link from "@/app/i18n/Link";
import type { Messages } from "@/app/i18n/messages";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { CONTACT_EMAIL, SITE_URL } from "@/app/lib/site-metadata";
import { JsonLd } from "@/app/components/JsonLd";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.meta.homeTitle, description: m.meta.homeDescription, ...(await translatedAlternates("/")) };
}

const GITHUB = "https://github.com/roint-network";

/** Tells search engines what ROInt is and stands for (one organization, every language). */
const ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "ROInt",
  alternateName: ["Real-time Olfactory Intelligence Network", "ROInt.network"],
  url: SITE_URL,
  logo: `${SITE_URL}/brand/roint-icon-512.png`,
  description: "An open network of low-cost electronic noses using AI to recognize odours, with sensor data anchored on the Peaq blockchain.",
  email: CONTACT_EMAIL,
  contactPoint: { "@type": "ContactPoint", contactType: "general enquiries", email: CONTACT_EMAIL, url: `${SITE_URL}/contact` },
  sameAs: [GITHUB, "https://www.npmjs.com/org/roint", "https://pypi.org/project/roint/"],
};

/** The site itself, so results can show its name rather than the bare domain. */
const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "ROInt.network",
  alternateName: ["ROInt", "Real-time Olfactory Intelligence Network"],
  url: SITE_URL,
  description: "An open network for machine olfaction: community-built electronic noses, open sensor datasets, and open AI.",
  publisher: { "@type": "Organization", name: "ROInt", url: SITE_URL },
};

/** Questions on the home page; the rest are on /faq. */
const HOME_FAQS = 5;

export default async function Home() {
  const m = await getMessages();
  const t = m.home;
  return (
    <main className="site-shell">
      {/* Who ROInt is and what the site is called, for search results. */}
      <JsonLd data={[ORGANIZATION, WEBSITE]} />
      <section className="hero">
        <HeroSky />
        <div className="container">
          <Link href="/testnet" className="announce">
            <span className="announce__dot" aria-hidden="true" />
            {m.testnet.pill}
            <span aria-hidden="true">→</span>
          </Link>
          <h1>
            {t.heroTitle} <span className="gradient-text">{t.heroTitleAccent}</span>
          </h1>
          <p className="lead">{t.heroLead}</p>
          <div className="button-row">
            <Link href="/app/add" className="button button--primary">{t.addNode}</Link>
            <Link href="/explorer" className="button button--secondary">{t.exploreData}</Link>
          </div>
          <HeroFlow text={t.flow} />
        </div>
      </section>

      <WhyRoint text={t.why} />

      <section className="section pt-6" id="live">
        <div className="container">
          <GlobalPulse eyebrow={t.liveEyebrow} title={t.liveTitle} lead={t.liveLead} uploadLabel={t.flow.toNetwork} />
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-title section-title--center">
            <p className="eyebrow">{t.howEyebrow}</p>
            <h2>{t.howTitle}</h2>
          </div>
          <ol className="journey">
            {t.steps.map((step, index) => (
              <li key={step.title}>
                <span className="journey__n">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
          <div className="journey__cta">
            <Link href="/app/add" className="button button--primary">{t.addNode}</Link>
            <Link href="/guide" className="text-link">{t.guideLink} →</Link>
          </div>
        </div>
      </section>

      <GetInvolved t={m.engage} />

      <section className="section" id="status">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.statusEyebrow}</p>
            <h2>{t.statusTitle}</h2>
            <p>{t.statusLead}</p>
          </div>
          <Suspense fallback={<ProjectStatusGrid status={m.status} text={m.status} />}>
            <ManagedProjectStatus />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={null}>
        <LatestPosts />
      </Suspense>

      <section className="section" id="faq">
        <div className="container grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div className="section-title">
            <p className="eyebrow">{t.faqEyebrow}</p>
            <h2>{t.faqTitle}</h2>
            <Link href="/faq" className="text-link mt-4 inline-block">{t.faqAll} →</Link>
          </div>
          <Suspense fallback={<FaqList faq={m.faq.slice(0, HOME_FAQS)} />}>
            <ManagedFaqs limit={HOME_FAQS} />
          </Suspense>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <h2>{t.ctaTitle}</h2>
            <p>{t.ctaLead}</p>
            <div className="button-row">
              <Link href="/app/add" className="button button--primary">{t.addNode}</Link>
              <a href={GITHUB} className="button button--secondary" target="_blank" rel="noopener noreferrer">{t.ctaGithub}</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function FaqList({ faq }: { faq: Messages["faq"] }) {
  return (
    <div className="faq-list">
      {faq.map((item) => (
        <details className="faq-item" key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
