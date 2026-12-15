import { isHex, verifyMessage } from "viem";
import { parseSiweMessage, validateSiweMessage } from "viem/siwe";
import { createSession, ensureIndexes, sessionCookie } from "@/app/lib/api-keys";
import { networkDb } from "@/app/lib/network-db";

type NonceDoc = { _id: string; createdAt: Date; expiresAt: Date; usedAt: Date | null };

function host(request: Request): string {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
}

/**
 * Sign-In with Ethereum (EIP-4361): checks the message is for this site, carries an unused
 * nonce we issued, is recent, and is signed by its address; then starts a 24-hour session
 * (HttpOnly cookie). Used by the API keys page; no email or password.
 */
export async function POST(request: Request) {
  let body: { message?: unknown; signature?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  if (typeof body.message !== "string" || body.message.length > 2000 || typeof body.signature !== "string" || !isHex(body.signature)) {
    return Response.json({ error: "A signed sign-in message is required." }, { status: 400 });
  }
  const message = parseSiweMessage(body.message);
  if (!message.address || !message.nonce || !message.issuedAt) return Response.json({ error: "That isn't a Sign-In with Ethereum message." }, { status: 400 });
  if (!validateSiweMessage({ message, domain: host(request) })) return Response.json({ error: "The message is for another site or has expired." }, { status: 401 });
  if (Math.abs(Date.now() - message.issuedAt.getTime()) > 10 * 60_000) return Response.json({ error: "The sign-in message is too old. Try again." }, { status: 401 });
  const valid = await verifyMessage({ address: message.address, message: body.message, signature: body.signature as `0x${string}` }).catch(() => false);
  if (!valid) return Response.json({ error: "The signature doesn't match the address." }, { status: 401 });
  try {
    const db = await networkDb();
    await ensureIndexes(db);
    const used = await db.collection<NonceDoc>("auth_nonces").findOneAndUpdate({ _id: message.nonce, usedAt: null, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } });
    if (!used) return Response.json({ error: "This sign-in request expired or was already used. Try again." }, { status: 401 });
    const token = await createSession(db, message.address);
    const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
    return Response.json({ address: message.address.toLowerCase() }, { headers: { "Set-Cookie": sessionCookie(token, secure), "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
