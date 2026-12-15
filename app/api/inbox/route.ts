import { clientIp } from "@/app/lib/geo";
import { isBot, parseInbox } from "@/app/lib/inbox";
import { networkDb } from "@/app/lib/network-db";
import { rateLimiter } from "@/app/lib/rate-limit";

// The feedback button and the contact form. Messages land in the admin console (Growth → Inbox).
// The IP is used in memory to slow down floods and is never stored.

const limited = rateLimiter(8, 10 * 60_000);

export async function POST(request: Request) {
  if (limited(clientIp(request))) return Response.json({ error: "Too many messages. Try again in a few minutes." }, { status: 429 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "invalid" }, { status: 400 });
  if (isBot(body)) return Response.json({ ok: true });
  const parsed = parseInbox(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  try {
    await (await networkDb()).collection("inbox").insertOne({ ...parsed.value, status: "new", createdAt: new Date() });
  } catch (error) {
    console.error("Could not store an inbox message.", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true });
}
