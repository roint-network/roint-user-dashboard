import type { Metadata } from "next";
import { UseCaseExplorer } from "@/app/components/UseCaseExplorer";
import { format } from "@/app/i18n/config";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getLocale, getMessages } from "@/app/i18n/server";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";
import { USE_CASES } from "@/app/lib/use-cases";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).useCasesPage;
  return { title: t.title, description: t.description, ...(await translatedAlternates("/use-cases")) };
}

export default async function UseCasesPage() {
  const [messages, locale] = await Promise.all([getMessages(), getLocale()]);
  const t = messages.useCasesPage;
  return (
    <main className="site-shell uc">
      <section className="uc-head">
        <div className="container">
          <div className="uc-head__row">
            <div>
              <p className="eyebrow">{t.eyebrow}</p>
              <h1>{t.heading}</h1>
              <p className="lead">{format(t.lead, { count: USE_CASES.length })}</p>
            </div>
            <div className="uc-head__actions">
              <a href="#partners" className="button button--brand">{t.partner}</a>
              <Link href="/explorer" className="button button--secondary">{t.liveNetwork}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container">
          <UseCaseExplorer t={t} locale={locale} />

          <div className="uc-foot">
            <div className="uc-limits">
              <h2>{t.limitsTitle}</h2>
              <ul>
                {t.limits.map((item) => <li key={item.label}><b>{item.label}</b> {item.text}</li>)}
              </ul>
            </div>
            <div className="uc-cta night" id="partners">
              <p className="eyebrow">{t.ctaEyebrow}</p>
              <h2>{t.ctaTitle}</h2>
              <p>{t.ctaText}</p>
              <div className="button-row">
                <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Partnership")}`} className="button button--brand">{t.ctaButton}</a>
                <Link href="/support" className="button button--secondary">{t.ctaSupport}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
