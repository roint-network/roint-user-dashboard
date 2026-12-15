import "server-only";

// Free API keys for the ROInt Open API, wallet sessions (Sign-In with Ethereum), and the
// rate limits applied to /v1 by proxy.ts. Keys and session tokens are stored only as SHA-256
// hashes; the plain key is shown to its owner once.

import { createHash, randomBytes } from "node:crypto";
import type { Db } from "mongodb";

export type ApiTier = "anonymous" | "free" | "research";

/** Requests per minute and per UTC day. */
export const LIMITS: Record<ApiTier, { minute: number; day: number }> = {
  anonymous: { minute: 30, day: 1_000 },
  free: { minute: 300, day: 50_000 },
  research: { minute: 1_200, day: 500_000 },
};

export const MAX_KEYS_PER_WALLET = 10;
export const SESSION_COOKIE = "roint_session";
export const SESSION_MS = 24 * 3600 * 1000;

export type ApiKeyDoc = {
  _id: string; // public key id, e.g. "k_3f9a…"
  hash: string; // sha256 of the full key
  prefix: string; // first characters, to recognise a key
  name: string;
  owner: string; // lowercase wallet
  tier: Exclude<ApiTier, "anonymous">;
  createdAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
};

export type AuthSessionDoc = { _id: string; wallet: string; createdAt: Date; expiresAt: Date };
type CounterDoc = { _id: string; count: number; expiresAt: Date };

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** `length` uniformly random base62 characters (bytes of 248 and above are skipped: no modulo bias). */
function base62(length: number): string {
  let out = "";
  while (out.length < length) {
    for (const byte of randomBytes(length * 2)) {
      if (byte < 248 && out.length < length) out += BASE62[byte % 62];
    }
  }
  return out;
}

/** A new key: `roint_` + 32 random base62 characters (~190 bits). */
export function newApiKey(): { key: string; id: string; prefix: string; hash: string } {
  const key = `roint_${base62(32)}`;
  return { key, id: `k_${base62(10)}`, prefix: key.slice(0, 12), hash: sha256(key) };
}

export function isApiKeyFormat(value: string): boolean {
  return /^roint_[0-9A-Za-z]{32}$/.test(value);
}

let indexes: Promise<unknown> | null = null;
export function ensureIndexes(db: Db) {
  indexes ??= Promise.all([
    db.collection<ApiKeyDoc>("api_keys").createIndex({ hash: 1 }, { unique: true }),
    db.collection<ApiKeyDoc>("api_keys").createIndex({ owner: 1, createdAt: -1 }),
    db.collection<CounterDoc>("api_usage").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection<AuthSessionDoc>("auth_sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]).catch((error: unknown) => {
    indexes = null;
    throw error;
  });
  return indexes;
}

// ------------------------------------------------------------------ rate limits

const minuteBucket = (now: number) => Math.floor(now / 60_000);
const dayBucket = (now: number) => new Date(now).toISOString().slice(0, 10);

async function bump(db: Db, id: string, expiresAt: Date): Promise<number> {
  const doc = await db.collection<CounterDoc>("api_usage").findOneAndUpdate({ _id: id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt } }, { upsert: true, returnDocument: "after" });
  return doc?.count ?? 1;
}

export type RateResult = { allowed: boolean; limit: number; remaining: number; resetSeconds: number; window: "minute" | "day" };

/**
 * Counts one request for `subject` (a key id or an IP) and decides whether it's allowed.
 * Fixed windows: per minute and per UTC day. Day counters for keys are kept 35 days (usage page).
 */
export async function consume(db: Db, subject: string, tier: ApiTier, now = Date.now()): Promise<RateResult> {
  const limits = LIMITS[tier];
  const minute = minuteBucket(now);
  const day = dayBucket(now);
  const keepDays = subject.startsWith("key:") ? 35 : 2;
  const [perMinute, perDay] = await Promise.all([
    bump(db, `${subject}:m:${minute}`, new Date((minute + 2) * 60_000)),
    bump(db, `${subject}:d:${day}`, new Date(now + keepDays * 86_400_000)),
  ]);
  const minuteReset = Math.ceil(((minute + 1) * 60_000 - now) / 1000);
  const dayReset = Math.ceil((Date.parse(`${day}T00:00:00Z`) + 86_400_000 - now) / 1000);
  if (perDay > limits.day) return { allowed: false, limit: limits.day, remaining: 0, resetSeconds: dayReset, window: "day" };
  if (perMinute > limits.minute) return { allowed: false, limit: limits.minute, remaining: 0, resetSeconds: minuteReset, window: "minute" };
  return { allowed: true, limit: limits.minute, remaining: limits.minute - perMinute, resetSeconds: minuteReset, window: "minute" };
}

/** Requests per UTC day for one key over the last `days` days (oldest first). */
export async function keyUsage(db: Db, keyId: string, days = 30, now = Date.now()) {
  const list = Array.from({ length: days }, (_, index) => dayBucket(now - (days - 1 - index) * 86_400_000));
  const docs = await db.collection<CounterDoc>("api_usage").find({ _id: { $in: list.map((day) => `key:${keyId}:d:${day}`) } }).toArray();
  const counts = new Map(docs.map((doc) => [doc._id.split(":d:")[1]!, doc.count]));
  return list.map((day) => ({ day, requests: counts.get(day) ?? 0 }));
}

// ------------------------------------------------------------------ keys and sessions

/** The key behind a plain key string, if it exists and isn't revoked. */
export async function findApiKey(db: Db, key: string): Promise<ApiKeyDoc | null> {
  if (!isApiKeyFormat(key)) return null;
  const doc = await db.collection<ApiKeyDoc>("api_keys").findOne({ hash: sha256(key), revokedAt: null });
  if (doc && (!doc.lastUsedAt || Date.now() - doc.lastUsedAt.getTime() > 60_000)) {
    // Recorded at most once a minute, so hot keys don't write on every request.
    void db.collection<ApiKeyDoc>("api_keys").updateOne({ _id: doc._id }, { $set: { lastUsedAt: new Date() } }).catch(() => undefined);
  }
  return doc;
}

export async function createSession(db: Db, wallet: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const now = new Date();
  await db.collection<AuthSessionDoc>("auth_sessions").insertOne({ _id: sha256(token), wallet: wallet.toLowerCase(), createdAt: now, expiresAt: new Date(now.getTime() + SESSION_MS) });
  return token;
}

function cookieValue(request: Request, name: string): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/** The wallet signed in on this request, from the session cookie. */
export async function sessionWallet(db: Db, request: Request): Promise<string | null> {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const session = await db.collection<AuthSessionDoc>("auth_sessions").findOne({ _id: sha256(token), expiresAt: { $gt: new Date() } });
  return session?.wallet ?? null;
}

export async function endSession(db: Db, request: Request) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (token) await db.collection<AuthSessionDoc>("auth_sessions").deleteOne({ _id: sha256(token) });
}

export function sessionCookie(token: string, secure: boolean, maxAgeSeconds = SESSION_MS / 1000) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure ? "; Secure" : ""}`;
}
