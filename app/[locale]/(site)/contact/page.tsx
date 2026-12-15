import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CopyAddress } from "@/app/components/CopyAddress";
import { CommunityRow } from "@/app/components/engage/CommunityRow";
import { ContactForm } from "@/app/components/engage/ContactForm";
import { BrainIcon, ChainIcon, ChatIcon, CodeIcon, FlaskIcon, GlobeIcon, SensorIcon } from "@/app/components/icons";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.meta.contactTitle, description: m.meta.contactDescription, ...(await translatedAlternates("/contact")) };
}

const GITHUB = "https://github.com/roint-network";
const SECURITY_POLICY = `${GITHUB}/.github/blob/main/SECURITY.md`;
// Text comes from the messages (by position); where each topic goes stays here. Each card picks
// its topic in the form above (#contact-<topic>); security reports go to the private policy.
const TOPICS: { href: string; icon: ReactNode; external?: boolean }[] = [
  { href: "#contact-question", icon: <GlobeIcon /> },
  { href: "#contact-research", icon: <BrainIcon /> },
  { href: "#contact-press", icon: <FlaskIcon /> },
  { href: "#contact-partnership", icon: <ChainIcon /> },
  { href: "#contact-bug", icon: <ChatIcon /> },
  { href: SECURITY_POLICY, icon: <CodeIcon />, external: true },
];
const HELP: { href: string; icon: ReactNode }[] = [
  { href: "/docs/quickstart", icon: <SensorIcon /> },
  { href: "/blog/set-up-metamask-for-roint", icon: <GlobeIcon /> },
  { href: "/blog/add-peaq-agung-testnet", icon: <ChainIcon /> },
  { href: "/developers", icon: <CodeIcon /> },
];

export default async function ContactPage() {
  const m = await getMessages();
  const t = m.contact;
  return (
    <main className="site-shell contact">
      <section className="night night-hero">
        <div className="container contact-hero">
          <div>
            <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.eyebrow}</p>
            <h1>{t.title} <span className="gradient-text">{t.titleAccent}</span></h1>
            <p className="lead">{t.lead}</p>
          </div>
          <div className="contact-card" id="contact-form">
            <h2 className="contact-card__label">{m.engage.contactForm.title}</h2>
            <p className="contact-card__lead">{m.engage.contactForm.lead}</p>
            <ContactForm />
            <div className="contact-card__email-row">
              <span>{m.engage.contactForm.or}</span>
              <a id="contact-email" href={`mailto:${CONTACT_EMAIL}`} className="text-link">{CONTACT_EMAIL}</a>
              <CopyAddress address={CONTACT_EMAIL} labels={{ copy: t.copy, copied: t.copied, failed: t.copyFailed }} className="button button--secondary button--small" selectId="contact-email" />
            </div>
            <p className="contact-card__note">{t.safety}</p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="topics">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.topicsEyebrow}</p>
            <h2 id="topics">{t.topicsTitle}</h2>
          </div>
          <div className="link-cards link-cards--3">
            {t.topics.map((topic, index) => {
              const { href, icon, external } = TOPICS[index]!;
              const body = (
                <>
                  <span className="icon-tile">{icon}</span>
                  <h3>{topic.title}</h3>
                  <p>{topic.detail}</p>
                  <span className="text-link">{topic.link}{external ? " ↗" : " →"}</span>
                </>
              );
              return external ? (
                <a key={href} href={href} className="link-card" target="_blank" rel="noopener noreferrer">{body}</a>
              ) : (
                <a key={href} href={href} className="link-card">{body}</a>
              );
            })}
          </div>
          <CommunityRow t={m.engage.community} />
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="help">
        <div className="container">
          <div className="contact-help">
            <div>
              <p className="eyebrow">{t.helpEyebrow}</p>
              <h2 id="help">{t.helpTitle}</h2>
              <p>{t.helpLead}</p>
            </div>
            <ul>
              {t.help.map((item, index) => (
                <li key={HELP[index]!.href}>
                  <Link href={HELP[index]!.href}>
                    <span className="icon-tile">{HELP[index]!.icon}</span>
                    <span><b>{item.title}</b><small>{item.detail}</small></span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
