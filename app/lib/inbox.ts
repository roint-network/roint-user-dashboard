// Messages from the site to the team (the feedback button and the contact form) and newsletter
// sign-ups. Validation only, so it is unit-testable; the routes store what passes.

export const CONTACT_TOPICS = ["question", "research", "press", "partnership", "funding", "bug"] as const;
export const RATINGS = ["bad", "ok", "great"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
export type Rating = (typeof RATINGS)[number];

export type InboxMessage = {
  kind: "feedback" | "contact";
  topic: ContactTopic | null;
  rating: Rating | null;
  message: string;
  email: string | null;
  name: string | null;
  page: string | null;
  locale: string | null;
};

export const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : "");
const pick = <T extends string>(value: unknown, options: readonly T[]): T | null => (options.includes(value as T) ? (value as T) : null);

export function parseEmail(value: unknown): string | null {
  const email = text(value, 254).toLowerCase();
  return EMAIL.test(email) ? email : null;
}

/** A filled-in honeypot field means a bot: the route answers "ok" and stores nothing. */
export const isBot = (body: Record<string, unknown>) => typeof body.website === "string" && body.website.length > 0;

export function parseInbox(body: Record<string, unknown>): { ok: true; value: InboxMessage } | { ok: false; error: string } {
  const kind = body.kind === "contact" ? "contact" : body.kind === "feedback" ? "feedback" : null;
  if (!kind) return { ok: false, error: "kind" };
  const message = text(body.message, 4000);
  const rating = pick(body.rating, RATINGS);
  // Feedback may be just a rating; a contact message needs words.
  if (kind === "contact" ? message.length < 10 : message.length < 2 && !rating) return { ok: false, error: "message" };
  const email = body.email ? parseEmail(body.email) : null;
  if (body.email && !email) return { ok: false, error: "email" };
  if (kind === "contact" && !email) return { ok: false, error: "email" };
  const topic = kind === "contact" ? pick(body.topic, CONTACT_TOPICS) ?? "question" : null;
  const page = text(body.page, 200);
  return {
    ok: true,
    value: {
      kind,
      topic,
      rating: kind === "feedback" ? rating : null,
      message,
      email,
      name: text(body.name, 100) || null,
      page: page.startsWith("/") ? page : null,
      locale: text(body.locale, 5) || null,
    },
  };
}
