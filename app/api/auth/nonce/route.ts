import { generateSiweNonce } from "viem/siwe";
import { networkDb } from "@/app/lib/network-db";

type NonceDoc = { _id: string; createdAt: Date; expiresAt: Date; usedAt: Date | null };

/** A single-use nonce for a Sign-In with Ethereum message, valid 10 minutes. */
export async function POST() {
  try {
    const db = await networkDb();
    const nonce = generateSiweNonce();
    const now = new Date();
    await db.collection<NonceDoc>("auth_nonces").insertOne({ _id: nonce, createdAt: now, expiresAt: new Date(now.getTime() + 10 * 60_000), usedAt: null });
    return Response.json({ nonce }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
