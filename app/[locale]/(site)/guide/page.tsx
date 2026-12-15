import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DayTimeline, LayersFlow, MerkleTree, SampleCurve, Screenshot, ValidityChecks } from "@/app/components/guide/Diagrams";
import { GuideToc } from "@/app/components/guide/GuideToc";
import { format } from "@/app/i18n/config";
import Link from "@/app/i18n/Link";
import { translatedAlternates } from "@/app/i18n/seo";
import { getMessages } from "@/app/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).guidePage;
  return { title: t.title, description: t.description, ...(await translatedAlternates("/guide")) };
}

// Chapter anchors stay the same in every language; titles come from the messages by position.
const IDS = ["why", "depin", "layers", "node", "connect", "reconnect", "valid", "samples", "rewards", "chain", "transactions", "peaq", "verify"] as const;
// Four parts: the idea, your node, data and rewards, on the chain (first chapter of each).
const PART_STARTS = [0, 3, 6, 9];
const START_TARGETS = ["why", "connect", "chain"];
const VERIFY_LINKS = ["/explorer", "/developers/guides/reward-root", "/developers", "https://github.com/roint-network/roint-firmware"];

function Chapter({ index, title, lead, part, children }: { index: number; title: string; lead: string; part?: { label: string; title: string }; children: ReactNode }) {
  return (
    <>
    {part && <div className="guide-part"><span>{part.label}</span><p>{part.title}</p></div>}
    <section id={IDS[index]} className="guide-chapter" aria-labelledby={`${IDS[index]}-title`}>
      <p className="guide-chapter__n">{String(index + 1).padStart(2, "0")}</p>
      <h2 id={`${IDS[index]}-title`}>{title}</h2>
      <p className="guide-chapter__lead">{lead}</p>
      {children}
    </section>
    </>
  );
}

const Cards = ({ items, columns = 2 }: { items: { title: string; detail: string }[]; columns?: 2 | 3 | 4 }) => (
  <div className={`guide-cards guide-cards--${columns}`}>
    {items.map((item) => <div key={item.title}><h3>{item.title}</h3><p>{item.detail}</p></div>)}
  </div>
);

const Table = ({ head, rows }: { head: string[]; rows: string[][] }) => (
  <div className="guide-table">
    <table>
      <thead><tr>{head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead>
      {/* data-label: on a phone each row stacks into a card, and the labels replace the header. */}
      <tbody>{rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i} data-label={head[i]}>{cell}</td>))}</tr>)}</tbody>
    </table>
  </div>
);

export default async function GuidePage() {
  const t = (await getMessages()).guidePage;
  const chapters = IDS.map((id, index) => ({ id, title: t.chapters[index]! }));
  const parts = PART_STARTS.map((start, index) => ({ start, label: format(t.partLabel, { n: index + 1 }), title: t.parts[index]! }));
  const partAt = (index: number) => parts.find((part) => part.start === index);
  return (
    <main className="site-shell guide">
      <section className="night night-hero">
        <div className="container">
          <p className="night-pill"><span className="night-pill__dot" aria-hidden="true" />{t.eyebrow}</p>
          <h1>{t.heading} <span className="gradient-text">{t.headingAccent}</span>{t.headingEnd}</h1>
          <p className="lead">{t.lead}</p>
          <p className="guide-meta">{t.chapterCount} · {t.meta}</p>
          <div className="guide-start">
            <p>{t.start.title}</p>
            <div>
              {t.start.items.map((item, index) => (
                <a key={item.title} href={`#${START_TARGETS[index]}`}>
                  <b>{item.title}</b>
                  <span>{item.detail}</span>
                  <i aria-hidden="true">↓</i>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container guide-body">
        <aside className="guide-body__side"><GuideToc label={t.tocLabel} chapters={chapters} parts={parts} /></aside>
        <div className="guide-body__main">
          <details className="guide-toc-mobile">
            <summary>{t.tocLabel} · {t.chapterCount}</summary>
            <ol>{chapters.map((chapter, index) => <li key={chapter.id}><a href={`#${chapter.id}`}><span>{String(index + 1).padStart(2, "0")}</span>{chapter.title}</a></li>)}</ol>
          </details>
          <Chapter index={0} part={partAt(0)} title={t.chapters[0]!} lead={t.why.lead}>
            {t.why.paragraphs.map((text) => <p key={text}>{text}</p>)}
            <h3 className="guide-sub">{t.why.usesTitle}</h3>
            <Cards items={t.why.uses} />
            <p className="guide-note">{t.why.honest}</p>
          </Chapter>

          <Chapter index={1} title={t.chapters[1]!} lead={t.depin.lead}>
            <ol className="guide-steps guide-steps--3">
              {t.depin.points.map((point, index) => <li key={point.title}><span>{index + 1}</span><h3>{point.title}</h3><p>{point.detail}</p></li>)}
            </ol>
            <p className="guide-note">{t.depin.note}</p>
          </Chapter>

          <Chapter index={2} title={t.chapters[2]!} lead={t.layers.lead}>
            <LayersFlow items={t.layers.items} packet={t.layers.packet} />
            <Screenshot src="/guide/explorer.webp" alt={t.layers.items[1]!.title} caption={t.screenshot} />
          </Chapter>

          <Chapter index={3} part={partAt(3)} title={t.chapters[3]!} lead={t.node.lead}>
            <h3 className="guide-sub">{t.node.whyTitle}</h3>
            <Cards items={t.node.why} />
            <h3 className="guide-sub">{t.node.sensorsTitle}</h3>
            <Cards items={t.node.sensors} />
            <p>{t.node.inside}</p>
            <p className="guide-note">{t.node.next}</p>
          </Chapter>

          <Chapter index={4} title={t.chapters[4]!} lead={t.connect.lead}>
            <ol className="guide-steps">
              {t.connect.steps.map((step, index) => <li key={step.title}><span>{index + 1}</span><h3>{step.title}</h3><p>{step.detail}</p></li>)}
            </ol>
            <figure className="guide-wiring">
              {/* The same wiring diagram the join flow draws for one MQ sensor on a classic ESP32. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mq135-mq3-wiring.svg" alt={t.connect.steps[1]!.detail} loading="lazy" />
            </figure>
            <p className="guide-note">{t.connect.need}</p>
            <Screenshot src="/guide/join.webp" alt={t.connect.caption} caption={t.connect.caption} />
            <Link href="/app/add" className="button button--brand">{t.connect.cta} →</Link>
          </Chapter>

          <Chapter index={5} title={t.chapters[5]!} lead={t.reconnect.lead}>
            <Table head={t.reconnect.head} rows={t.reconnect.rows} />
            <Screenshot src="/guide/node.webp" alt={t.reconnect.rows[2]![2]!} caption={t.screenshot} />
          </Chapter>

          <Chapter index={6} part={partAt(6)} title={t.chapters[6]!} lead={t.valid.lead}>
            <h3 className="guide-sub">{t.valid.checksTitle}</h3>
            <ValidityChecks checks={t.valid.checks} />
            <h3 className="guide-sub">{t.valid.flagsTitle}</h3>
            <Table head={t.valid.head} rows={t.valid.flags} />
            <p className="guide-note">{t.valid.note}</p>
          </Chapter>

          <Chapter index={7} title={t.chapters[7]!} lead={t.samples.lead}>
            <h3 className="guide-sub">{t.samples.timelineTitle}</h3>
            <SampleCurve phases={t.samples.phases} />
            <p>{t.samples.how}</p>
            <p>{t.samples.calibrate}</p>
            <h3 className="guide-sub">{t.samples.gatesTitle}</h3>
            <Cards items={t.samples.gates} columns={3} />
            <p>{t.samples.events}</p>
            <p className="guide-note">{t.samples.rewardNote}</p>
            <Screenshot src="/guide/samples.webp" alt={t.samples.caption} caption={t.samples.caption} />
          </Chapter>

          <Chapter index={8} title={t.chapters[8]!} lead={t.rewards.lead}>
            <dl className="guide-stats">
              {t.rewards.stats.map((stat) => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
            </dl>
            <h3 className="guide-sub">{t.rewards.flowTitle}</h3>
            <ol className="guide-steps guide-steps--4">
              {t.rewards.flow.map((step, index) => <li key={step.title}><span>{index + 1}</span><h3>{step.title}</h3><p>{step.detail}</p></li>)}
            </ol>
            <p>{t.rewards.whoPays}</p>
            <p>{t.rewards.cumulative}</p>
            <p className="guide-note">{t.rewards.tiers}</p>
            <Screenshot src="/guide/rewards.webp" alt={t.rewards.caption} caption={t.rewards.caption} />
            <Link href="/docs/rewards" className="text-link">{t.rewards.more} →</Link>
          </Chapter>

          <Chapter index={9} part={partAt(9)} title={t.chapters[9]!} lead={t.chain.lead}>
            <div className="guide-split">
              <div className="guide-split__on"><h3>{t.chain.onTitle}</h3><ul>{t.chain.on.map((item) => <li key={item}>{item}</li>)}</ul></div>
              <div className="guide-split__off"><h3>{t.chain.offTitle}</h3><ul>{t.chain.off.map((item) => <li key={item}>{item}</li>)}</ul></div>
            </div>
            <h3 className="guide-sub">{t.chain.merkleTitle}</h3>
            <MerkleTree leaf={t.chain.leaf} root={t.chain.root} />
            <p>{t.chain.merkle}</p>
            <Screenshot src="/guide/onchain.webp" alt={t.chain.caption} caption={t.chain.caption} />
          </Chapter>

          <Chapter index={10} title={t.chapters[10]!} lead={t.tx.lead}>
            <Table head={t.tx.head} rows={t.tx.rows} />
            <h3 className="guide-sub">{t.tx.dayTitle}</h3>
            <DayTimeline labels={t.tx.day} />
            <p>{t.tx.gas}</p>
            <p className="guide-note">{t.tx.free}</p>
          </Chapter>

          <Chapter index={11} title={t.chapters[11]!} lead={t.peaq.lead}>
            <Cards items={t.peaq.why} columns={3} />
            <p>{t.peaq.network}</p>
            <h3 className="guide-sub">{t.peaq.storageTitle}</h3>
            <Cards items={t.peaq.storage} columns={3} />
          </Chapter>

          <Chapter index={12} title={t.chapters[12]!} lead={t.verify.lead}>
            <Cards items={t.verify.items} />
            <div className="guide-links">
              {t.verify.links.map((label, index) => {
                const href = VERIFY_LINKS[index]!;
                return href.startsWith("http")
                  ? <a key={href} href={href} className="button button--secondary" target="_blank" rel="noopener noreferrer">{label} ↗</a>
                  : <Link key={href} href={href} className="button button--secondary">{label} →</Link>;
              })}
            </div>
            <Screenshot src="/guide/proof.webp" alt={t.verify.caption} caption={t.verify.caption} />
          </Chapter>

          <section className="guide-cta">
            <h2>{t.cta.title}</h2>
            <p>{t.cta.lead}</p>
            <div className="button-row">
              <Link href="/app/add" className="button button--brand">{t.cta.primary} →</Link>
              <Link href="/docs/quickstart" className="button button--secondary">{t.cta.secondary}</Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
