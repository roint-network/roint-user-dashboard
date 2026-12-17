import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CopyAddress } from "@/app/components/CopyAddress";
import { CodeIcon, FlaskIcon, GitHubIcon, GlobeIcon, LinkedInIcon, SensorIcon, XIcon } from "@/app/components/icons";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { JsonLd } from "@/app/components/JsonLd";
import { CONTACT_EMAIL, SITE_URL } from "@/app/lib/site-metadata";
import { FOUNDER } from "@/app/lib/team";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.meta.aboutTitle, description: m.meta.aboutDescription, ...(await translatedAlternates("/about")) };
}

// Text comes from the messages (by position); links and icons stay here.
const INVOLVED: { href: string; icon: ReactNode }[] = [
  { href: "/app/add", icon: <SensorIcon /> },
  { href: "/docs/quickstart", icon: <FlaskIcon /> },
  { href: "/developers", icon: <CodeIcon /> },
  { href: "/support", icon: <GlobeIcon /> },
];
/** The founder as a researcher: search engines and academic indexes match the ORCID iD. */
const PERSON_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: FOUNDER.name,
  url: `${SITE_URL}/about`,
  jobTitle: "Independent Researcher",
  address: { "@type": "PostalAddress", addressLocality: "Kathmandu", addressCountry: "NP" },
  ...(FOUNDER.orcid && { identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: FOUNDER.orcid.split("/").pop() } }),
  sameAs: [FOUNDER.orcid, ...Object.values(FOUNDER.links)].filter(Boolean),
  knowsAbout: ["Electronic nose", "Machine olfaction", "Gas sensors", "Edge AI", "Distributed sensor networks", "Research reproducibility"],
  affiliation: { "@type": "Organization", name: "ROInt (Real-time Olfactory Intelligence Network)", url: SITE_URL },
};
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
const SECURITY_POLICY = "https://github.com/roint-network/.github/blob/main/SECURITY.md";

export default async function AboutPage() {
  const m = await getMessages();
  const t = m.about;
  return (
    <main className="site-shell about">
      <JsonLd data={PERSON_SCHEMA} />
      <section className="night night-hero">
        <div className="container">
          <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.eyebrow}</p>
          <h1>{t.title} <span className="gradient-text">{t.titleAccent}</span></h1>
          <p className="lead">{t.lead}</p>
          <div className="button-row">
            <Link href="/contact" className="button button--brand">{t.contactTitle} →</Link>
            <Link href="/docs/quickstart" className="button button--secondary">{t.involved[1]!.title}</Link>
          </div>
          <dl className="night-facts" aria-label={t.factsTitle}>
            {t.facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section" aria-labelledby="why">
        <div className="container about-story">
          <h2 id="why">{t.whyTitle}</h2>
          <div>
            {t.why.map((paragraph, index) => <p key={paragraph} className={index === 0 ? "about-story__lead" : undefined}>{paragraph}</p>)}
          </div>
        </div>
      </section>

      <section className="section pt-0" id="team" aria-labelledby="team-title">
        <div className="container about-story">
          <div>
            <h2 id="team-title">{t.teamTitle}</h2>
            <p className="about-team__lead">{t.teamLead}</p>
          </div>
          <article className="about-founder">
            {FOUNDER.photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- a small local square photo
              <img className="about-founder__photo" src={FOUNDER.photo} alt={FOUNDER.name} width={120} height={120} />
            ) : (
              <span className="about-founder__photo about-founder__photo--initials" aria-hidden="true">{initials(FOUNDER.name)}</span>
            )}
            <div>
              <h3>{FOUNDER.name}</h3>
              <p className="about-founder__role">{t.founderRole} · {FOUNDER.location}</p>
              <p>{t.founderBio}</p>
              <p className="about-founder__skills">{t.founderSkills}</p>
              <div className="community-icons">
                {FOUNDER.links.website && <a href={FOUNDER.links.website} target="_blank" rel="noopener noreferrer" aria-label="Website"><GlobeIcon size={18} /></a>}
                {FOUNDER.orcid && <a href={FOUNDER.orcid} target="_blank" rel="noopener noreferrer me" aria-label="ORCID" className="orcid-link">iD</a>}
                {FOUNDER.links.github && <a href={FOUNDER.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><GitHubIcon /></a>}
                {FOUNDER.links.linkedin && <a href={FOUNDER.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><LinkedInIcon /></a>}
                {FOUNDER.links.x && <a href={FOUNDER.links.x} target="_blank" rel="noopener noreferrer" aria-label="X"><XIcon /></a>}
                <a href={`mailto:${CONTACT_EMAIL}`} aria-label={t.emailButton}>@</a>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="principles">
        <div className="container">
          <div className="section-title">
            <h2 id="principles">{t.principlesTitle}</h2>
          </div>
          <ol className="num-cards">
            {t.principles.map((principle, index) => (
              <li key={principle.title}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{principle.title}</h3>
                <p>{principle.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section pt-0" id="contact" aria-labelledby="contact-title">
        <div className="container">
          <div className="contact-band night">
            <div>
              <h2 id="contact-title">{t.contactTitle}</h2>
              <p>{t.contactLead}</p>
              <a className="contact-band__email" id="contact-email" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <div className="button-row">
                <a className="button button--brand" href={`mailto:${CONTACT_EMAIL}`}>{t.emailButton} →</a>
                <CopyAddress address={CONTACT_EMAIL} labels={{ copy: t.copy, copied: t.copied, failed: t.copyFailed }} className="button button--secondary" selectId="contact-email" />
                <Link href="/contact" className="text-link">{m.contact.allWays} →</Link>
              </div>
            </div>
            <ul className="contact-band__notes">
              <li>
                {t.security}{" "}
                <a href={SECURITY_POLICY} target="_blank" rel="noopener noreferrer" className="text-link">{t.securityLink} ↗</a>
              </li>
              <li>{t.safety}</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="involved">
        <div className="container">
          <div className="section-title">
            <h2 id="involved">{t.involvedTitle}</h2>
          </div>
          <div className="link-cards">
            {t.involved.map((item, index) => (
              <Link key={INVOLVED[index]!.href} href={INVOLVED[index]!.href} className="link-card">
                <span className="icon-tile">{INVOLVED[index]!.icon}</span>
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
