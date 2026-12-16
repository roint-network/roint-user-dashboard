import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import type { ReactNode } from "react";
import { BrainIcon, ChainIcon, CodeIcon, FlaskIcon, GlobeIcon, SensorIcon } from "@/app/components/icons";
import { apiVersion, operationHref, referenceGroups } from "@/app/lib/docs-nav";
import { renderDoc } from "@/app/lib/dev-render";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "ROInt Open API and developer docs | ROInt.network",
  description: "The free ROInt Open API: e-nose sensor data, Merkle proofs on Peaq, open daily datasets, and AI modules. Quickstart, guides, Python and TypeScript SDKs.",
  path: "/developers",
});

const START: { href: string; icon: ReactNode; title: string; detail: string }[] = [
  { href: "/developers/quickstart", icon: <CodeIcon />, title: "Quickstart", detail: "Your first request in under a minute. No key, no sign-up." },
  { href: "/developers/reference", icon: <GlobeIcon />, title: "API reference", detail: "Every endpoint with parameters, fields, samples, and live requests." },
  { href: "/developers/guides", icon: <FlaskIcon />, title: "Guides", detail: "Complete recipes: verify proofs, check datasets, analyse readings." },
];

const CONCEPTS: { href: string; icon: ReactNode; title: string; detail: string }[] = [
  { href: "/developers/nodes-and-readings", icon: <SensorIcon />, title: "Nodes and readings", detail: "ESP32 nodes with MQ gas sensors, signing raw readings every 10 seconds." },
  { href: "/developers/uploads-and-proofs", icon: <ChainIcon />, title: "Uploads and proofs", detail: "Every upload sealed into a Merkle root on Peaq, with a proof you can check." },
  { href: "/developers/datasets", icon: <GlobeIcon />, title: "Datasets", detail: "One CSV or Parquet file per UTC day, hash on-chain, CC BY 4.0." },
  { href: "/developers/ai-modules", icon: <BrainIcon />, title: "AI modules", detail: "Open models with model cards and on-chain fingerprints." },
];

const FIRST_CALL = `\`\`\`bash curl
curl https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const { data } = await (await fetch("https://roint.network/v1/network")).json();
\`\`\`

\`\`\`python Python
from roint import Client

print(Client().network())
\`\`\``;

export default function DevelopersPage() {
  const sections = referenceGroups();
  const endpoints = sections.reduce((sum, section) => sum + section.operations.length, 0);
  const { html } = renderDoc(FIRST_CALL);
  return (
    <div className="dx-page" data-wide>
      <div className="dx-article dx-home">
        <header className="dx-hero">
          <p className="eyebrow m-0">ROInt Open API · v{apiVersion} · free</p>
          <h1>Build with the <span className="gradient-text">open nose</span></h1>
          <p>
            Sensor data from ROInt Nodes around the world, proven on Peaq, as a free and open API. The data (CC BY 4.0),
            the models, the code, and the proofs are all open.
          </p>
          <div className="button-row">
            <Link href="/developers/quickstart" className="button button--primary">Get started →</Link>
            <Link href="/developers/reference" className="button button--secondary">API reference</Link>
          </div>
        </header>

        <div className="dx-tiles">
          {START.map((item) => (
            <Link key={item.href} href={item.href} className="dx-tile">
              <span className="icon-tile">{item.icon}</span>
              <b>{item.title}</b>
              <span>{item.detail}</span>
            </Link>
          ))}
        </div>

        <section className="dx-split" aria-labelledby="first-call">
          <div>
            <h2 id="first-call">Make your first call</h2>
            <p>No key needed: 30 requests a minute. A free key, created by signing in with your wallet, gives 300.</p>
            <dl className="dx-facts dx-facts--stack">
              <div><dt>Base URL</dt><dd><code>https://roint.network/v1</code></dd></div>
              <div><dt>Format</dt><dd>JSON, CORS enabled</dd></div>
              <div><dt>Endpoints</dt><dd>{endpoints}, none of them write data</dd></div>
            </dl>
            <Link href="/app/api" className="text-link">Get a free API key →</Link>
          </div>
          <div className="prose dx-prose" dangerouslySetInnerHTML={{ __html: html }} />
        </section>

        <section aria-labelledby="concepts">
          <div className="dx-section-head">
            <h2 id="concepts">Core concepts</h2>
            <Link href="/developers/nodes-and-readings" className="text-link">Read the concepts →</Link>
          </div>
          <div className="dx-cards dx-cards--4">
            {CONCEPTS.map((item) => (
              <Link key={item.href} href={item.href} className="dx-card">
                <span className="icon-tile">{item.icon}</span>
                <b>{item.title}</b>
                <span>{item.detail}</span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="explore">
          <div className="dx-section-head">
            <h2 id="explore">Explore the API</h2>
            <Link href="/developers/reference" className="text-link">All {endpoints} endpoints →</Link>
          </div>
          <div className="dx-cards">
            {sections.map((section) => (
              <div key={section.slug} className="dx-card dx-card--api">
                <Link href={`/developers/reference/${section.slug}`}><b>{section.title}</b></Link>
                <ul>
                  {section.operations.slice(0, 3).map((op) => (
                    <li key={op.id}>
                      <Link href={operationHref(op)}>
                        <span className="dx-method" data-method={op.method}>{op.method.toUpperCase()}</span>
                        <code>{op.path}</code>
                      </Link>
                    </li>
                  ))}
                  {section.operations.length > 3 && <li><Link href={`/developers/reference/${section.slug}`} className="dx-card__more">+{section.operations.length - 3} more</Link></li>}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="sdks">
          <div className="dx-section-head">
            <h2 id="sdks">SDKs</h2>
          </div>
          <div className="dx-cards dx-cards--2">
            <Link href="/developers/sdk-python" className="dx-card dx-card--sdk">
              <b>Python</b>
              <code>pip install roint</code>
              <span>The whole API, proof and dataset verification, and pandas helpers.</span>
            </Link>
            <Link href="/developers/sdk-typescript" className="dx-card dx-card--sdk">
              <b>TypeScript</b>
              <code>npm install @roint/sdk</code>
              <span>Network client, node signature checks, and Peaq contract helpers.</span>
            </Link>
          </div>
          <p className="dx-sdk-links">
            <a className="text-link" href="https://pypi.org/project/roint/" target="_blank" rel="noopener noreferrer">roint on PyPI ↗</a>
            <span aria-hidden="true"> · </span>
            <a className="text-link" href="https://www.npmjs.com/package/@roint/sdk" target="_blank" rel="noopener noreferrer">@roint/sdk on npm ↗</a>
            <span aria-hidden="true"> · </span>
            <a className="text-link" href="https://github.com/roint-network" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a>
          </p>
        </section>

        <nav className="dx-pager" aria-label="Next page">
          <span />
          <Link href="/developers/quickstart" rel="next" className="dx-pager__next"><small>Next →</small><span>Quickstart</span></Link>
        </nav>
      </div>
    </div>
  );
}
