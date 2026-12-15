import { networkDb, type ChallengeDoc } from "@/app/lib/network-db";
import { newChallenge } from "@/app/lib/node-crypto";

const CHALLENGE_TTL_MS = 10 * 60 * 1000;

/** Issues a one-time challenge that the node signs over USB and the wallet signs to claim it. */
export async function POST() {
  try {
    const db = await networkDb();
    const challenge = newChallenge();
    const now = new Date();
    await db.collection<ChallengeDoc>("challenges").insertOne({
      _id: challenge,
      createdAt: now,
      expiresAt: new Date(now.getTime() + CHALLENGE_TTL_MS),
      usedAt: null,
    });
    return Response.json({ challenge }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not issue a node challenge.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
