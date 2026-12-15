import { cache } from "react";
import { connection } from "next/server";
import Link from "@/app/i18n/Link";
import type { Messages } from "@/app/i18n/messages";
import { getLocale, getMessages } from "@/app/i18n/server";

export type FaqEntry = {
  question: string;
  answer: string;
};

type PublicContent = {
  faqs: FaqEntry[];
  projectStatus: {
    live: string;
    inResearch: string;
    notAvailable: string;
  };
  updatedAt?: string;
};

type ContentResult = {
  content: PublicContent | null;
  connection: "connected" | "not-configured" | "unavailable";
};

const readContent = cache(async (): Promise<ContentResult> => {
  const endpoint = process.env.ROINT_PUBLIC_CONTENT_URL;
  if (!endpoint) return { content: null, connection: "not-configured" };

  // Request-time content: wait for a real request so the prerender keeps the built-in
  // fallback instead of starting a fetch that Next rejects when the prerender ends.
  await connection();

  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("ROINT_PUBLIC_CONTENT_URL must use HTTP or HTTPS.");
    }
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      console.error(`Public project content endpoint returned HTTP ${response.status}.`);
      return { content: null, connection: "unavailable" };
    }

    const data: unknown = await response.json();
    if (!isPublicContent(data)) {
      console.error("Public project content endpoint returned an invalid response.");
      return { content: null, connection: "unavailable" };
    }
    return { content: data, connection: "connected" };
  } catch (error) {
    console.error("Could not load admin-managed public project content.", error);
    return { content: null, connection: "unavailable" };
  }
});

function isPublicContent(value: unknown): value is PublicContent {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  const status = data.projectStatus;
  return Array.isArray(data.faqs) &&
    data.faqs.length > 0 &&
    data.faqs.every((faq) =>
      faq && typeof faq === "object" &&
      typeof faq.question === "string" &&
      typeof faq.answer === "string"
    ) &&
    status !== null && typeof status === "object" &&
    typeof (status as Record<string, unknown>).live === "string" &&
    typeof (status as Record<string, unknown>).inResearch === "string" &&
    typeof (status as Record<string, unknown>).notAvailable === "string";
}

/** The FAQ questions: managed in the admin console (English); other languages use their translated copy. */
export async function faqEntries(): Promise<FaqEntry[]> {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return locale === "en" ? (await readContent()).content?.faqs ?? messages.faq : messages.faq;
}

/** The FAQ list; `limit` shows only the first questions (the home page links to /faq for the rest). */
export async function ManagedFaqs({ limit }: { limit?: number }) {
  const faqs = (await faqEntries()).slice(0, limit);
  return (
    <div className="faq-list">
      {faqs.map((item, index) => (
        <details className="faq-item" key={`${item.question}-${index}`}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

// Links for each status column; the item text comes from the messages, by position.
const statusColumns = [
  {
    key: "live",
    badge: "badge badge--live",
    label: "labelLive",
    items: "liveItems",
    hrefs: ["/app/add", "/explorer", "/leaderboard", "/intelligence", "/explorer", "/testnet", "/app/rewards", "/developers", "/developers", "/blog/air-anomaly-first-open-ai-module"],
  },
  {
    key: "inResearch",
    badge: "badge badge--beta",
    label: "labelNext",
    items: "nextItems",
    hrefs: ["/docs/hardware", "/docs/sample-sessions", "/app/rewards", "/explorer"],
  },
  {
    key: "notAvailable",
    badge: "badge badge--planned",
    label: "labelLater",
    items: "laterItems",
    hrefs: ["/docs/hardware", "/docs/ai-ml", "/docs/ai-ml"],
  },
] as const;

/** Beta status: the one-line summaries come from the admin console in English. */
export async function ManagedProjectStatus() {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const status = locale === "en" ? (await readContent()).content?.projectStatus ?? messages.status : messages.status;
  return <ProjectStatusGrid status={status} text={messages.status} />;
}

export function ProjectStatusGrid({ status, text }: { status: PublicContent["projectStatus"]; text: Messages["status"] }) {
  const [live, ...later] = statusColumns;
  return (
    <div className="roadmap">
      <StatusColumn column={live} status={status} text={text} />
      <div className="roadmap__side">
        {later.map((column) => <StatusColumn key={column.key} column={column} status={status} text={text} />)}
      </div>
    </div>
  );
}

function StatusColumn({ column, status, text }: { column: (typeof statusColumns)[number]; status: PublicContent["projectStatus"]; text: Messages["status"] }) {
  return (
    <section className="roadmap__col" data-kind={column.key}>
      <div className="roadmap__head">
        <span className={column.badge}>{text[column.label]}</span>
        <p>{status[column.key]}</p>
      </div>
      <ul>
        {column.hrefs.map((href, index) => {
          const item = text[column.items][index];
          if (!item) return null;
          return (
            <li key={`${column.key}-${index}`}>
              {href.startsWith("http") ? (
                <a href={href} target="_blank" rel="noopener noreferrer">{item} ↗</a>
              ) : (
                <Link href={href}>{item}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
