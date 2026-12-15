import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { Leaderboard } from "@/app/components/Leaderboard";
import Link from "@/app/i18n/Link";
import type { Messages } from "@/app/i18n/messages";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { formatReward, TIERS } from "@/app/lib/rewards";
import { getSettings } from "@/app/lib/settings-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).leaderboardPage;
  return { title: t.title, description: t.description, ...(await translatedAlternates("/leaderboard")) };
}

export default async function LeaderboardPage() {
  const t = (await getMessages()).leaderboardPage;
  return (
    <main className="site-shell lb">
      <Leaderboard
        t={t.board}
        intro={
          <>
            <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.pill}</p>
            <h1>{t.heading} <span className="gradient-text">{t.headingAccent}</span></h1>
            <p className="lead">{t.lead}</p>
            <div className="button-row">
              <Link href="/app/add" className="button button--brand">{t.addNode}</Link>
              <a href="#climb" className="button button--secondary">{t.howRewards}</a>
            </div>
          </>
        }
      />

      <section className="section lb-climb" id="climb" aria-labelledby="climb-title">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.climbEyebrow}</p>
            <h2 id="climb-title">{t.climbTitle}</h2>
            <p>{t.climbLead}</p>
          </div>
          <Suspense fallback={<div className="lb-rates" aria-hidden="true" />}>
            <Rates t={t.rates} />
          </Suspense>
          <p className="lb-more"><Link href="/docs/rewards" className="text-link">{t.fullMath}</Link></p>

          <div className="lb-split">
            <section className="lb-tiers" aria-labelledby="tiers">
              <h3 id="tiers">{t.tiersTitle}</h3>
              <p>{t.tiersLead}</p>
              <ol>
                {TIERS.map((tier, index) => (
                  <li key={tier.name} style={{ "--step": index } as CSSProperties}>
                    <span className="tier">{tier.name}</span>
                    <b>{tier.min.toLocaleString()}+</b>
                    <small>tROINT</small>
                  </li>
                ))}
              </ol>
            </section>
            <section className="lb-rules" aria-labelledby="no-reward">
              <h3 id="no-reward">{t.noRewardTitle}</h3>
              <ul>
                {t.noReward.map((item) => <li key={item.title}><b>{item.title}</b><span>{item.detail}</span></li>)}
              </ul>
              <Link href="/docs/quickstart" className="text-link">{t.setupLink}</Link>
            </section>
          </div>
        </div>
      </section>

      <section className="intel-join-wrap" aria-labelledby="join">
        <div className="container">
          <div className="lb-cta night">
            <div>
              <p className="eyebrow">{t.ctaEyebrow}</p>
              <h2 id="join">{t.ctaTitle}</h2>
              <p>{t.ctaText}</p>
            </div>
            <div className="button-row">
              <Link href="/app/add" className="button button--brand">{t.addNode}</Link>
              <Link href="/blog/set-up-metamask-for-roint" className="button button--secondary">{t.ctaWallet}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

async function Rates({ t }: { t: Messages["leaderboardPage"]["rates"] }) {
  await connection();
  const settings = await getSettings().catch(() => null);
  if (!settings) return <p className="notice">{t.unavailable}</p>;
  if (!settings.rewardsEnabled) return <p className="notice">{t.paused}</p>;
  return (
    <dl className="lb-rates">
      <div><dt>{t.perUpload}</dt><dd>{formatReward(settings.rewardPerUpload)} <small>tROINT</small></dd><span>{t.perUploadNote}</span></div>
      <div><dt>{t.cap}</dt><dd>{formatReward(settings.dailyCapPerNode)} <small>tROINT</small></dd><span>{t.capNote}</span></div>
      <div><dt>{t.firmware}</dt><dd className="mono">{settings.minFirmware}</dd><span>{t.firmwareNote}</span></div>
    </dl>
  );
}
