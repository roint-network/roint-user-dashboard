// The demo network switch (Admin → Settings). Off: simulated nodes are left out of public lists,
// maps, and counts. On: they are shown, badged as simulated. Real data is never affected.
import type { Db } from "mongodb";
import type { NodeDoc } from "./network-db.ts";
import { getSettings } from "./settings-server.ts";

let cache: { at: number; ids: string[] } | null = null;
const CACHE_MS = 30_000;

/** Node IDs to hide from public views: every simulated node while the demo network is off, else none. */
export async function hiddenNodeIds(db: Db): Promise<string[]> {
  if ((await getSettings()).demoNetwork) return [];
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.ids;
  const ids = (await db.collection<NodeDoc>("nodes").find({ simulated: true }, { projection: { _id: 1 } }).toArray()).map((node) => node._id);
  cache = { at: Date.now(), ids };
  return ids;
}

/** A Mongo filter on a node-ID field that leaves hidden nodes out (empty when nothing is hidden). */
export function visibleNodes(field: string, hidden: string[]): Record<string, unknown> {
  return hidden.length ? { [field]: { $nin: hidden } } : {};
}
