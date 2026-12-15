import "server-only";

import { networkDb } from "./network-db.ts";
import { DEFAULT_SETTINGS, normalizeSettings, type NetworkSettings } from "./settings.ts";

const CACHE_MS = 5_000;
let cache: { at: number; settings: NetworkSettings } | null = null;

/** Live network settings from the admin console (collection "settings", _id "network"), cached for 5 s. */
export async function getSettings(): Promise<NetworkSettings> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.settings;
  try {
    const db = await networkDb();
    const doc = await db.collection<{ _id: string }>("settings").findOne({ _id: "network" });
    const settings = normalizeSettings(doc ?? DEFAULT_SETTINGS);
    cache = { at: Date.now(), settings };
    return settings;
  } catch (error) {
    console.error("Could not read network settings; using defaults.", error);
    return cache?.settings ?? DEFAULT_SETTINGS;
  }
}
