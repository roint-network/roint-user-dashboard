import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CommunityRow } from "@/app/components/engage/CommunityRow";
import { BrainIcon, CodeIcon, GitHubIcon, SensorIcon } from "@/app/components/icons";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.meta.supportTitle, description: m.meta.supportDescription, ...(await translatedAlternates("/support")) };
}

const OTHER: { href: string; icon: ReactNode }[] = [
  { href: "/app/add", icon: <SensorIcon /> },
  { href: "/app", icon: <BrainIcon /> },
  { href: "/docs/contributing", icon: <CodeIcon /> },
  { href: "https://github.com/roint-network", icon: <GitHubIcon /> },
];

// Online donations are paused until there is a transparent, legal way to accept them (a fiscal
// host). Sponsors and partners write to us instead; no wallet address is published.
export default async function SupportPage() {
  const m = await getMessages();
  const t = m.support;
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.emailSubject)}`;
  return (
    <main className="site-shell support">
      <section className="night night-hero">
        <div className="container support-hero">
          <div>
            <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.eyebrow}</p>
            <h1>{t.title} <span className="gradient-text">{t.titleAccent}</span></h1>
            <p className="lead">{t.lead}</p>
          </div>

          <section className="support-card" aria-labelledby="donate">
            <h2 id="donate">{t.soonLabel}</h2>
            <p className="support-card__soon">{t.soonTitle}</p>
            <p className="support-card__lead">{t.soonLead}</p>
            <div className="support-card__partner">
              <h3>{t.partnerTitle}</h3>
              <p>{t.partnerLead}</p>
              <a className="support-card__email" href={mailto}>{CONTACT_EMAIL}</a>
              <div className="button-row">
                <a className="button button--brand button--small" href={mailto}>{t.emailButton} →</a>
                <Link href="/contact#contact-funding" className="text-link">{t.contactLink} →</Link>
              </div>
            </div>
            <p className="support-card__note">{t.safety}</p>
          </section>
        </div>
      </section>

      <section className="section" aria-labelledby="other">
        <div className="container">
          <div className="section-title">
            <h2 id="other">{t.otherTitle}</h2>
          </div>
          <div className="link-cards">
            {t.other.map((item, index) => {
              const { href, icon } = OTHER[index]!;
              const body = <><span className="icon-tile">{icon}</span><h3>{item.title}</h3><p>{item.detail}</p><span className="text-link">{item.link}</span></>;
              return href.startsWith("http") ? (
                <a key={href} href={href} className="link-card" target="_blank" rel="noopener noreferrer">{body}</a>
              ) : (
                <Link key={href} href={href} className="link-card">{body}</Link>
              );
            })}
          </div>
          <CommunityRow t={m.engage.community} />
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="uses">
        <div className="container">
          <div className="section-title">
            <h2 id="uses">{t.usesTitle}</h2>
          </div>
          <ol className="num-cards">
            {t.uses.map((item, index) => (
              <li key={item.title}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </li>
            ))}
          </ol>
          <p className="support-thanks">{t.thanks}</p>
        </div>
      </section>
    </main>
  );
}
