import { ConsentSettingsLink } from "@/app/components/AnalyticsConsent";
import { Logo } from "@/app/components/Logo";
import { CommunityLinks } from "@/app/components/engage/CommunityLinks";
import { NewsletterForm } from "@/app/components/engage/NewsletterForm";
import { OpenFeedbackButton } from "@/app/components/engage/OpenFeedbackButton";
import Link from "@/app/i18n/Link";
import { getLocale, getMessages } from "@/app/i18n/server";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";

const GITHUB = "https://github.com/roint-network";
// Translation fixes come in through the contact form until the site repository is public.
const TRANSLATIONS = "/contact";

export async function SiteFooter() {
  const [t, locale] = await Promise.all([getMessages().then((messages) => messages.footer), getLocale()]);
  const columns = [
    {
      title: t.build,
      links: [
        { href: "/guide", label: t.guide },
        { href: "/app/add", label: t.joinNetwork },
        { href: "/docs/quickstart#wiring", label: t.wiringGuide },
        { href: "/docs/hardware", label: t.hardwareGuide },
        { href: "/docs/firmware", label: t.firmware },
      ],
    },
    {
      title: t.network,
      links: [
        { href: "/explorer", label: t.liveNetwork },
        { href: "/app", label: t.contributorApp },
        { href: "/testnet", label: t.contracts },
        { href: "/developers", label: t.apiDocs },
        { href: "/developers/sdk-typescript", label: t.sdk },
      ],
    },
    {
      title: t.research,
      links: [
        { href: "/blog", label: t.blog },
        { href: "/intelligence", label: t.intelligence },
        { href: "/use-cases", label: t.useCases },
        { href: "/whitepaper", label: t.proposal },
        { href: "/docs/ai-ml", label: t.aiPlan },
        { href: "/docs/data-schema", label: t.dataSchema },
        { href: "/docs/research-questions", label: t.openQuestions },
      ],
    },
    {
      title: t.community,
      links: [
        { href: "/about", label: t.aboutUs },
        { href: "/contact", label: t.contact },
        { href: "/faq", label: t.faq },
        { href: "/support", label: t.support },
        { href: "/docs/contributing", label: t.contributing },
        { href: "#feedback", label: t.feedback },
        { href: `${GITHUB}/.github/blob/main/CODE_OF_CONDUCT.md`, label: t.conduct },
        { href: "/brand", label: t.brand },
      ],
    },
  ];

  return (
    <footer className="site-footer">
      <div className="container site-footer__top">
        <div className="site-footer__about">
          <Link href="/" className="brand" aria-label="ROInt.network">
            <Logo />
          </Link>
          <p>{t.about}</p>
          <a className="site-footer__email" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          <CommunityLinks variant="icons" />
          <NewsletterForm compact />
        </div>
        <div className="site-footer__cols">
          {columns.map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.href === "#feedback" ? (
                      <OpenFeedbackButton className="site-footer__link-button">{link.label}</OpenFeedbackButton>
                    ) : link.href.startsWith("http") ? (
                      <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>
                    ) : (
                      <Link href={link.href}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <p className="site-footer__wordmark" aria-hidden="true">ROInt.network</p>
      <div className="container site-footer__bottom">
        <Link href="/testnet">{t.status}</Link>
        <nav className="site-footer__legal" aria-label={t.legal}>
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.terms}</Link>
          <a href={`${GITHUB}/.github/blob/main/SECURITY.md`} target="_blank" rel="noopener noreferrer">{t.security}</a>
          <Link href="/terms#open-source">{t.licence}</Link>
          <ConsentSettingsLink />
        </nav>
        {locale !== "en" && <Link className="site-footer__translation" href={TRANSLATIONS}>{t.translation}</Link>}
      </div>
    </footer>
  );
}
