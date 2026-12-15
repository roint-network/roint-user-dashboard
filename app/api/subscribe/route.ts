import { randomBytes } from "node:crypto";
import { clientIp } from "@/app/lib/geo";
import { isBot, parseEmail } from "@/app/lib/inbox";
import { networkDb } from "@/app/lib/network-db";
import { rateLimiter } from "@/app/lib/rate-limit";
import { SITE_URL } from "@/app/lib/site-metadata";

// The monthly network report: sign up (POST) and one-click unsubscribe (GET ?unsubscribe=<token>,
// the link at the bottom of every issue). Only the email, language, and dates are stored.

type Subscriber = { _id: string; email: string; locale: string | null; status: "subscribed" | "unsubscribed"; token: string; createdAt: Date; updatedAt: Date };

const limited = rateLimiter(5, 10 * 60_000);

export async function POST(request: Request) {
  if (limited(clientIp(request))) return Response.json({ error: "Too many sign-ups. Try again in a few minutes." }, { status: 429 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "invalid" }, { status: 400 });
  if (isBot(body)) return Response.json({ ok: true });
  const email = parseEmail(body.email);
  if (!email) return Response.json({ error: "email" }, { status: 400 });
  const locale = typeof body.locale === "string" && /^[a-z]{2}$/.test(body.locale) ? body.locale : null;
  const now = new Date();
  try {
    await (await networkDb()).collection<Subscriber>("subscribers").updateOne(
      { _id: email },
      { $set: { status: "subscribed", locale, updatedAt: now }, $setOnInsert: { email, token: randomBytes(24).toString("hex"), createdAt: now } },
      { upsert: true },
    );
  } catch (error) {
    console.error("Could not store a newsletter sign-up.", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true });
}

const page = (title: string, text: string) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>` +
      `<body style="font:16px/1.6 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 16px;color:#111"><h1 style="font-size:1.4rem">${title}</h1><p>${text}</p><p><a href="${SITE_URL}">roint.network</a></p></body>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("unsubscribe") ?? "";
  if (!/^[0-9a-f]{48}$/.test(token)) return page("Link not recognised", "This unsubscribe link is incomplete. Copy the whole link from the email, or write to hello@roint.network.");
  const result = await (await networkDb()).collection<Subscriber>("subscribers").updateOne({ token }, { $set: { status: "unsubscribed", updatedAt: new Date() } });
  return result.matchedCount
    ? page("You're unsubscribed", "You won't get the ROInt network report any more. Changed your mind? Sign up again at the bottom of any page.")
    : page("Link not recognised", "We couldn't find this sign-up. You may already be unsubscribed.");
}
