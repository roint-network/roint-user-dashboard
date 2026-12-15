import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense, type ReactNode } from "react";
import IntelligenceVisual from "@/app/components/IntelligenceVisual";
import { BrainIcon, ChainIcon, CodeIcon, FlaskIcon, GlobeIcon, SensorIcon } from "@/app/components/icons";
import { format } from "@/app/i18n/config";
import Link from "@/app/i18n/Link";
import type { Messages } from "@/app/i18n/messages";
import { translatedAlternates } from "@/app/i18n/seo";
import { getLocale, getMessages } from "@/app/i18n/server";
import { aiLab, MILESTONES, type AiLab } from "@/app/lib/ai-lab";
import { networkDb } from "@/app/lib/network-db";

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: m.meta.aiTitle, description: m.meta.aiDescription, ...(await translatedAlternates("/intelligence")) };
}

const AGUNG_TX = "https://agung-testnet.subscan.io/tx/";

/** One database read shared by every live section of the page. */
const lab = cache(async (): Promise<AiLab | null> => {
  await connection();
  try {
    return await aiLab(await networkDb());
  } catch (error) {
    console.error("Intelligence page: network database unavailable.", error);
    return null;
  }
});

/** Strings and number formatting for the current language. */
const text = cache(async () => {
  const [messages, locale] = await Promise.all([getMessages(), getLocale()]);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  return {
    t: messages.ai,
    n: (value: number) => value.toLocaleString(locale),
    ago: (iso: string) => {
      const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
      return minutes < 60 ? relative.format(-minutes, "minute") : minutes < 1440 ? relative.format(-Math.round(minutes / 60), "hour") : relative.format(-Math.round(minutes / 1440), "day");
    },
  };
});

const PIPELINE_ICONS: ReactNode[] = [<SensorIcon key="s" />, <GlobeIcon key="g" />, <FlaskIcon key="f" />, <BrainIcon key="b" />, <ChainIcon key="c" />, <CodeIcon key="d" />];
const PIPELINE_STATS: ((d: AiLab, t: Messages["ai"], n: (v: number) => string) => string)[] = [
  (d, t, n) => format(t.statOnline, { online: n(d.nodes.active), total: n(d.nodes.real) }),
  (d, t, n) => format(t.statEvents, { count: n(d.events.total) }),
  (d, t, n) => format(t.statLabels, { labels: n(d.events.labelled), samples: n(d.sessions.accepted) }),
  (d, t, n) => format(t.statModules, { count: n(d.modules.length) }),
  (d, t, n) => format(t.statCommitted, { count: n(d.modules.filter((module) => module.commitment).length) }),
  (_d, t) => t.statFree,
];
const JOIN: { href: string; icon: ReactNode }[] = [
  { href: "/app", icon: <FlaskIcon /> },
  { href: "/app/samples", icon: <SensorIcon /> },
  { href: "/developers/datasets", icon: <BrainIcon /> },
  { href: "/developers/ai-modules", icon: <CodeIcon /> },
];

export default async function IntelligencePage() {
  const { t } = await text();
  return (
    <main className="site-shell intel">
      <section className="intel-hero night">
        <div className="container intel-hero__grid">
          <div className="intel-hero__copy">
            <p className="intel-brand"><span className="intel-brand__dot" aria-hidden="true" />{t.eyebrow}</p>
            <h1>{t.title} <span className="gradient-text">{t.titleAccent}</span></h1>
            <p className="lead">{t.lead}</p>
            <div className="button-row">
              <Link href="/app/samples" className="button button--brand">{t.contribute}</Link>
              <Link href="/developers/ai-modules" className="button button--secondary">{t.useModels}</Link>
            </div>
          </div>
          <IntelligenceVisual labels={{ label: t.visualLabel, readings: t.pipeline[0]!.title, model: t.pipeline[3]!.title, proof: t.pipeline[4]!.title }} />
        </div>
        <div className="container">
          <Suspense fallback={<div className="intel-pulse" aria-hidden="true" />}>
            <Pulse />
          </Suspense>
        </div>
      </section>

      <section className="section" aria-labelledby="question">
        <div className="container">
          <div className="section-title section-title--row">
            <div>
              <p className="eyebrow">{t.questionEyebrow}</p>
              <h2 id="question">{t.questionTitle}</h2>
              <p>{t.questionLead}</p>
            </div>
            <Link href="/docs/research-questions" className="text-link">{t.questionLink}</Link>
          </div>
          <ol className="intel-challenges">
            {t.challenges.map((item, index) => (
              <li key={index}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="modules">
        <div className="container">
          <div className="section-title section-title--row">
            <div>
              <p className="eyebrow">{t.modulesEyebrow}</p>
              <h2 id="modules">{t.modulesTitle}</h2>
            </div>
            <Link href="/developers/reference/ai" className="text-link">{t.apiReference}</Link>
          </div>
          <Suspense fallback={<p className="text-muted">{t.loading}</p>}>
            <Modules />
          </Suspense>
          <h3 className="intel-subhead">{t.roadmapModules}</h3>
          <ol className="intel-planned">
            {t.planned.map((item) => (
              <li key={item.letter} data-status={item.status}>
                <div className="intel-planned__top">
                  <span className="intel-planned__letter">{item.letter}</span>
                  <span className={`badge ${item.status === "next" ? "badge--beta" : "badge--planned"}`}>{item.status === "next" ? t.statusNext : item.status === "later" ? t.statusLater : t.statusPlanned}</span>
                </div>
                <b>{item.name}</b>
                <p>{item.detail}</p>
                <small>{format(t.needs, { what: item.needs })}</small>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="intel-band night" aria-labelledby="pipeline">
        <div className="container">
          <div className="section-title section-title--center">
            <p className="eyebrow">{t.pipelineEyebrow}</p>
            <h2 id="pipeline">{t.pipelineTitle}</h2>
            <p>{t.pipelineLead}</p>
          </div>
          <Suspense fallback={<Pipeline data={null} t={t} n={String} />}>
            <LivePipeline />
          </Suspense>
        </div>
      </section>

      <section className="section" aria-labelledby="now">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow intel-live-eyebrow">{t.nowEyebrow}</p>
            <h2 id="now">{t.nowTitle}</h2>
          </div>
          <Suspense fallback={<p className="text-muted">{t.loading}</p>}>
            <LiveNow />
          </Suspense>
        </div>
      </section>

      <section className="section intel-section--flush" aria-labelledby="library">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.libraryEyebrow}</p>
            <h2 id="library">{t.libraryTitle}</h2>
            <p>{t.libraryLead}</p>
          </div>
          <Suspense fallback={<p className="text-muted">{t.loading}</p>}>
            <Library />
          </Suspense>
        </div>
      </section>

      <section className="section" aria-labelledby="roadmap">
        <div className="container">
          <div className="section-title section-title--center">
            <p className="eyebrow">{t.roadmapEyebrow}</p>
            <h2 id="roadmap">{t.roadmapTitle}</h2>
            <p>{t.roadmapLead}</p>
          </div>
          <ol className="intel-phases">
            {t.phases.map((phase) => (
              <li key={phase.phase} data-status={phase.status}>
                <div className="intel-phases__head">
                  <span>{phase.phase}</span>
                  <em>{phase.status === "done" ? t.phaseDone : phase.status === "now" ? t.phaseNow : t.phaseLater}</em>
                </div>
                <h3>{phase.title}</h3>
                <ul>{phase.items.map((item) => <li key={item.text} data-done={"done" in item && item.done ? true : undefined}>{item.text}</li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section intel-section--flush" aria-labelledby="science">
        <div className="container">
          <div className="section-title">
            <p className="eyebrow">{t.methodEyebrow}</p>
            <h2 id="science">{t.methodTitle}</h2>
          </div>
          <div className="intel-principles">
            {t.principles.map((item, index) => (
              <article key={item.title}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="questions">
        <div className="container intel-split">
          <div>
            <p className="eyebrow">{t.questionsEyebrow}</p>
            <h2 id="questions">{t.questionsTitle}</h2>
            <p>{t.questionsLead}</p>
            <div className="button-row">
              <Link href="/docs/research-protocols" className="button button--secondary button--small">{t.protocols}</Link>
              <a href="https://github.com/roint-network" className="button button--secondary button--small" target="_blank" rel="noopener noreferrer">{t.discuss}</a>
            </div>
          </div>
          <dl className="intel-questions">
            {t.questions.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.detail}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="intel-join-wrap" aria-labelledby="join">
        <div className="container">
          <div className="intel-join night">
            <div className="section-title section-title--center">
              <p className="eyebrow">{t.joinEyebrow}</p>
              <h2 id="join">{t.joinTitle}</h2>
            </div>
            <div className="intel-join__grid">
              {JOIN.map((item, index) => {
                const copy = t.join[index]!;
                return (
                  <Link key={item.href} href={item.href} className="intel-join__card">
                    <span className="icon-tile">{item.icon}</span>
                    <h3>{copy.title}</h3>
                    <p>{copy.detail}</p>
                    <span className="text-link">{copy.link}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

async function Pulse() {
  const [data, { t, n }] = await Promise.all([lab(), text()]);
  if (!data) return <div className="intel-pulse" aria-hidden="true" />;
  const live = data.modules.filter((module) => module.status === "live").length;
  return (
    <dl className="intel-pulse">
      <div><dt>{t.pulseModules}</dt><dd>{n(live)}<small> {format(t.pulseOf, { total: n(data.modules.length + t.planned.length) })}</small></dd></div>
      <div><dt>{t.pulseJudged}</dt><dd>{n(data.nodes.judged)}</dd></div>
      <div><dt>{t.pulseLabels}</dt><dd>{n(data.events.labelled)}</dd></div>
      <div><dt>{t.pulseSessions}</dt><dd>{n(data.sessions.accepted)}</dd></div>
    </dl>
  );
}

function Pipeline({ data, t, n }: { data: AiLab | null; t: Messages["ai"]; n: (value: number) => string }) {
  return (
    <ol className="intel-pipeline">
      {t.pipeline.map((stage, index) => (
        <li key={index}>
          <div className="intel-pipeline__top">
            <span className="icon-tile">{PIPELINE_ICONS[index]}</span>
            <span className="intel-pipeline__step">{String(index + 1).padStart(2, "0")} · {stage.step}</span>
          </div>
          <h3>{stage.title}</h3>
          <p>{stage.detail}</p>
          <strong>{data ? PIPELINE_STATS[index]!(data, t, n) : " "}</strong>
        </li>
      ))}
    </ol>
  );
}

async function LivePipeline() {
  const [data, { t, n }] = await Promise.all([lab(), text()]);
  return <Pipeline data={data} t={t} n={n} />;
}

async function Modules() {
  const [data, { t, n }] = await Promise.all([lab(), text()]);
  if (!data) return <p className="notice">{format(t.modulesUnavailable, { path: "/v1/models" })}</p>;
  const percent = (value: number | null) => (value === null ? t.metricNotYet : `${Math.round(value * 100)}%`);
  const metric = (key: string, value: number | null) =>
    key === "recall" ? [t.metricRecall, percent(value)]
      : key === "precision" ? [t.metricPrecision, percent(value)]
        : key === "falseAlarms" ? [t.metricFalseAlarms, value === null ? "—" : value.toFixed(2)]
          : key === "episodes" ? [t.metricBenchmark, format(t.metricEpisodes, { count: n(value ?? 0) })]
            : key === "labels" ? [t.metricLabels, n(value ?? 0)]
              : [t.metricAccuracy, percent(value)];
  return (
    <div className="intel-modules">
      {data.modules.map((module) => {
        const copy = (t.moduleText as Record<string, { name: string; task: string; limits: string } | undefined>)[module.id];
        return (
          <article key={module.id} className="intel-module" data-status={module.status}>
            <div className="intel-module__top">
              <span className={`badge ${module.status === "live" ? "badge--live" : "badge--beta"}`}>{module.status === "live" ? t.statusLive : t.statusLearning}</span>
              <code>{module.id} · v{module.version}</code>
            </div>
            <h3>{copy?.name ?? module.name}</h3>
            <p>{copy?.task ?? module.task}</p>
            <dl className="intel-module__metrics">
              {module.metrics.map((item) => {
                const [label, value] = metric(item.key, item.value);
                return <div key={item.key}><dt>{label}</dt><dd>{value}</dd></div>;
              })}
            </dl>
            {module.status !== "live" && <p className="intel-module__note">{format(t.learningNote, { min: n(data.events.minExamples), count: n(data.events.labelled) })}</p>}
            {(copy?.limits ?? module.limitations) && <p className="intel-module__limits"><b>{t.limits}</b> {copy?.limits ?? module.limitations}</p>}
            <div className="intel-module__links">
              <a href={`/v1/models/${module.id}`} target="_blank" rel="noopener noreferrer">{t.modelCard}</a>
              <Link href="/developers/ai-modules">{t.howToCall}</Link>
              {module.commitment?.txHash ? (
                <a href={`${AGUNG_TX}${module.commitment.txHash}`} target="_blank" rel="noopener noreferrer">
                  {module.commitment.blockNumber ? format(t.fingerprintBlock, { block: n(module.commitment.blockNumber) }) : t.fingerprint}
                </a>
              ) : (
                <span>{module.status === "live" ? t.fingerprintPending : t.fingerprintLater}</span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

async function LiveNow() {
  const [data, { t, n, ago }] = await Promise.all([lab(), text()]);
  if (!data) return <p className="notice">{t.liveUnavailable}</p>;
  return (
    <div className="intel-live">
      <section className="card">
        <div className="card-head"><h3 className="m-0">{t.unusualTitle}</h3><span className="badge badge--live">air-anomaly</span></div>
        {data.unusual.length === 0 ? (
          <p className="intel-empty">{data.nodes.judged === 0 ? t.unusualNone : format(t.unusualNormal, { count: n(data.nodes.judged) })}</p>
        ) : (
          <ul className="intel-rows">
            {data.unusual.map((row) => (
              <li key={`${row.node}-${row.sensor}`}>
                <Link href={`/nodes/${row.node}`}><b>{row.name}</b><span>{[row.city, row.sensor].filter(Boolean).join(" · ")}</span></Link>
                <strong>×{row.ratio.toFixed(2)}</strong>
                <small>{row.since ? format(t.since, { time: ago(row.since) }) : t.now}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card">
        <div className="card-head"><h3 className="m-0">{t.eventsTitle}</h3><span className="badge badge--beta">smell-events</span></div>
        {data.recent.length === 0 ? (
          <p className="intel-empty">{data.events.total === 0 ? t.eventsNone : format(t.eventsUnnamed, { count: n(data.events.total) })} {t.eventsHint}</p>
        ) : (
          <ul className="intel-rows">
            {data.recent.map((event) => (
              <li key={event.id}>
                <Link href={`/nodes/${event.node}`}><b>{event.label ?? event.prediction?.label}</b><span>{event.label ? t.namedByOwner : format(t.modelGuess, { percent: Math.round((event.prediction?.confidence ?? 0) * 100) })}</span></Link>
                <strong>×{event.peakRatio.toFixed(2)}</strong>
                <small>{event.name} · {ago(event.endedAt)}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Progress({ label, value, target, detail, n }: { label: string; value: number; target: number; detail: string; n: (value: number) => string }) {
  const share = Math.min(1, value / target);
  return (
    <div className="intel-progress">
      <div className="intel-progress__top"><b>{label}</b><span><strong>{n(value)}</strong> / {n(target)}</span></div>
      <div className="intel-progress__bar" role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={value} aria-label={label}><i style={{ width: `${Math.max(share * 100, value > 0 ? 2 : 0)}%` }} /></div>
      <small>{detail}</small>
    </div>
  );
}

async function Library() {
  const [data, { t, n }] = await Promise.all([lab(), text()]);
  if (!data) return <p className="notice">{t.libraryUnavailable}</p>;
  return (
    <div className="intel-library">
      <div className="intel-library__goals">
        <Progress n={n} label={t.goalNodes} value={data.nodes.active} target={MILESTONES.nodes} detail={t.goalNodesDetail} />
        <Progress n={n} label={t.goalLabels} value={data.events.labelled} target={MILESTONES.labelledEvents} detail={t.goalLabelsDetail} />
        <Progress n={n} label={t.goalSessions} value={data.sessions.accepted} target={MILESTONES.sampleSessions} detail={data.sessions.rejected ? format(t.goalSessionsRejected, { count: n(data.sessions.rejected) }) : t.goalSessionsDetail} />
        <Progress n={n} label={format(t.goalSmells, { count: MILESTONES.nodesPerSmell })} value={data.libraryReady} target={MILESTONES.librarySmells} detail={t.goalSmellsDetail} />
      </div>
      <section className="card intel-library__table">
        <div className="card-head"><h3 className="m-0">{t.samplesTitle}</h3><span className="text-sm text-muted">{format(t.catalogue, { count: n(data.catalogue) })}</span></div>
        {data.library.length === 0 ? (
          <p className="intel-empty">{t.samplesNone}</p>
        ) : (
          <table>
            <thead><tr><th>{t.colSmell}</th><th>{t.colSessions}</th><th>{t.colNodes}</th></tr></thead>
            <tbody>
              {data.library.map((row) => (
                <tr key={row.id}><td>{row.name}</td><td>{n(row.sessions)}</td><td>{n(row.nodes)}{row.nodes >= MILESTONES.nodesPerSmell ? " ✓" : ""}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <Link href="/docs/sample-sessions" className="text-link text-sm">{t.samplesHow}</Link>
      </section>
    </div>
  );
}
