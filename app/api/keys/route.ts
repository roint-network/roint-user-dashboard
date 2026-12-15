import { ensureIndexes, keyUsage, LIMITS, MAX_KEYS_PER_WALLET, newApiKey, sessionWallet, type ApiKeyDoc } from "@/app/lib/api-keys";
import { networkDb } from "@/app/lib/network-db";

const noStore = { "Cache-Control": "no-store" };

/** The signed-in wallet's API keys with 30 days of usage. Never returns key secrets. */
export async function GET(request: Request) {
  try {
    const db = await networkDb();
    const wallet = await sessionWallet(db, request);
    if (!wallet) return Response.json({ error: "Sign in with your wallet first." }, { status: 401, headers: noStore });
    const keys = await db.collection<ApiKeyDoc>("api_keys").find({ owner: wallet }, { sort: { createdAt: -1 } }).toArray();
    const rows = await Promise.all(
      keys.map(async (key) => ({
        id: key._id,
        name: key.name,
        prefix: key.prefix,
        tier: key.tier,
        limits: LIMITS[key.tier],
        createdAt: key.createdAt.toISOString(),
        lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
        revokedAt: key.revokedAt?.toISOString() ?? null,
        usage: await keyUsage(db, key._id),
      })),
    );
    return Response.json({ wallet, keys: rows, anonymous: LIMITS.anonymous, max: MAX_KEYS_PER_WALLET }, { headers: noStore });
  } catch {
    return Response.json({ error: "The network database is unavailable." }, { status: 503, headers: noStore });
  }
}

/** Creates a key for the signed-in wallet. The plain key is in this response only. */
export async function POST(request: Request) {
  let body: { name?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400, headers: noStore });
  }
  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 1 || name.length > 40) return Response.json({ error: "Give the key a name (1–40 characters)." }, { status: 400, headers: noStore });
  try {
    const db = await networkDb();
    await ensureIndexes(db);
    const wallet = await sessionWallet(db, request);
    if (!wallet) return Response.json({ error: "Sign in with your wallet first." }, { status: 401, headers: noStore });
    const keys = db.collection<ApiKeyDoc>("api_keys");
    if ((await keys.countDocuments({ owner: wallet, revokedAt: null })) >= MAX_KEYS_PER_WALLET) {
      return Response.json({ error: `Up to ${MAX_KEYS_PER_WALLET} active keys per wallet. Revoke one first.` }, { status: 409, headers: noStore });
    }
    const created = newApiKey();
    await keys.insertOne({ _id: created.id, hash: created.hash, prefix: created.prefix, name, owner: wallet, tier: "free", createdAt: new Date(), lastUsedAt: null, revokedAt: null });
    return Response.json({ id: created.id, key: created.key, prefix: created.prefix, name, tier: "free", limits: LIMITS.free }, { headers: noStore });
  } catch {
    return Response.json({ error: "The network database is unavailable." }, { status: 503, headers: noStore });
  }
}
