import type { ReactNode } from "react";
import { ChatIcon, CodeIcon, HeartIcon, SensorIcon } from "@/app/components/icons";
import Link from "@/app/i18n/Link";
import type { Messages } from "@/app/i18n/messages";
import { CommunityRow } from "./CommunityRow";
import { OpenFeedbackButton } from "./OpenFeedbackButton";

// Text comes from the messages (by position); where each card goes stays here.
const CARDS: { href: string | null; icon: ReactNode }[] = [
  { href: "/app/add", icon: <SensorIcon /> },
  { href: "/support", icon: <HeartIcon /> },
  { href: "/docs/contributing", icon: <CodeIcon /> },
  { href: null, icon: <ChatIcon /> },
];

/** The four ways to take part (home page), with the community channels below. */
export function GetInvolved({ t }: { t: Messages["engage"] }) {
  return (
    <section className="section" id="get-involved" aria-labelledby="get-involved-title">
      <div className="container">
        <div className="section-title">
          <p className="eyebrow">{t.involved.eyebrow}</p>
          <h2 id="get-involved-title">{t.involved.title}</h2>
        </div>
        <div className="link-cards involved-cards">
          {t.involved.cards.map((card, index) => {
            const { href, icon } = CARDS[index]!;
            const body = <><span className="icon-tile">{icon}</span><h3>{card.title}</h3><p>{card.detail}</p><span className="text-link">{card.link} →</span></>;
            return href ? (
              <Link key={card.title} href={href} className="link-card">{body}</Link>
            ) : (
              <OpenFeedbackButton key={card.title} className="link-card involved-cards__button">{body}</OpenFeedbackButton>
            );
          })}
        </div>
        <CommunityRow t={t.community} />
      </div>
    </section>
  );
}
