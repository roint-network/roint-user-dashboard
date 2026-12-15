import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { format } from "@/app/i18n/config";
import Link from "@/app/i18n/Link";
import type { Messages } from "@/app/i18n/messages";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";
import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).testnetPage;
  return { title: t.title, description: t.description, ...(await translatedAlternates("/testnet")) };
}

// Text comes from the messages (by position); tones and statuses stay here.
const MEAN_TONES = ["ok", "warn", "warn", "warn"] as const;
const ROAD_STATUS = ["now", "now", "next", "later"] as const;

export default async function TestnetPage() {
  const t = (await getMessages()).testnetPage;
  return (
    <main className="site-shell testnet">
      <section className="night night-hero">
        <div className="container">
          <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.eyebrow}</p>
          <h1>{t.heading} <span className="gradient-text">{t.headingAccent}</span></h1>
          <p className="lead">{t.lead}</p>
          <div className="button-row">
            <Link href="/app/add" className="button button--brand">{t.addNode}</Link>
            <Link href="/blog/add-peaq-agung-testnet" className="button button--secondary">{t.addWallet}</Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="means">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.meansEyebrow}</p>
            <h2 id="means">{t.meansTitle}</h2>
          </div>
          <ul className="testnet-means">
            {t.means.map((item, index) => (
              <li key={item.title} data-tone={MEAN_TONES[index]}>
                <span aria-hidden="true">{MEAN_TONES[index] === "ok" ? "✓" : "!"}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="details">
        <div className="container">
          <div className="section-title section-title--row">
            <div>
              <p className="eyebrow">{t.networkEyebrow}</p>
              <h2 id="details">{t.networkTitle}</h2>
            </div>
            <Link href="/blog/add-peaq-agung-testnet" className="text-link">{t.walletGuide}</Link>
          </div>
          <Suspense fallback={<div className="testnet-details" aria-hidden="true" />}>
            <Details t={t} />
          </Suspense>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="road">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.roadEyebrow}</p>
            <h2 id="road">{t.roadTitle}</h2>
          </div>
          <ol className="testnet-road">
            {t.road.map((step, index) => (
              <li key={step.title} data-status={ROAD_STATUS[index]}>
                <span className="testnet-road__n">{index + 1}</span>
                <em>{t.status[ROAD_STATUS[index]!]}</em>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
          <p className="testnet-note">{t.termsBefore} <Link href="/terms">{t.terms}</Link>{t.termsAfter}</p>
        </div>
      </section>
    </main>
  );
}

async function Details({ t }: { t: Messages["testnetPage"] }) {
  await connection();
  const settings = await getSettings().catch(() => null);
  if (!settings) return <p className="notice">{t.unavailable} <Link href="/blog/add-peaq-agung-testnet">{t.walletGuideShort}</Link>.</p>;
  const chain = activeChain(settings);
  const explorer = chain.explorerUrl.replace(/\/$/, "");
  const network = [
    [t.fields.name, chain.name],
    [t.fields.chainId, String(chain.chainId)],
    [t.fields.rpc, chain.rpcUrl],
    [t.fields.currency, chain.currency],
    [t.fields.explorer, chain.explorerUrl],
  ] as const;
  const contracts = [
    ["NodeRegistry", t.contracts.registry, chain.registryAddress],
    ["tROINT (ROIntToken)", t.contracts.token, chain.tokenAddress],
    ["RewardDistributor", t.contracts.distributor, chain.distributorAddress],
  ] as const;
  return (
    <div className="testnet-details">
      <dl className="testnet-kv">
        {network.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd className="mono">{value}</dd></div>
        ))}
        {chain.faucetUrl && <div><dt>{t.fields.testTokens}</dt><dd><a href={chain.faucetUrl} target="_blank" rel="noopener noreferrer">{format(t.fields.faucet, { currency: chain.currency })}</a></dd></div>}
      </dl>
      <ul className="testnet-contracts">
        {contracts.map(([name, role, address]) => (
          <li key={name}>
            <span><b>{name}</b><small>{role}</small></span>
            {address ? <a href={`${explorer}/account/${address}`} target="_blank" rel="noopener noreferrer" className="mono">{address.slice(0, 8)}…{address.slice(-6)} ↗</a> : <span className="text-muted">{t.contracts.notDeployed}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
