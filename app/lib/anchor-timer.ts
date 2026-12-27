import "server-only";

import { maybeAnchor } from "./anchor.ts";
import { networkDb } from "./network-db.ts";

/**
 * Anchoring also runs on a timer, not only after an upload. Without it, the last uploads before
 * nodes go quiet, finished dataset days and reward roots would wait for the next upload.
 * maybeAnchor takes a database lock and keeps its own schedule (seal interval, chain step), so a
 * tick that has nothing due does nothing, and several server processes never double-send.
 */
const DEFAULT_TICK_MS = 60_000;

export function anchorTickMs(value = process.env.ROINT_ANCHOR_TICK_MS): number | null {
  if (value === "0" || value === "off") return null;
  const ms = Number(value ?? DEFAULT_TICK_MS);
  return Number.isFinite(ms) && ms >= 10_000 ? ms : DEFAULT_TICK_MS;
}

const STARTED = Symbol.for("roint.anchorTimer");

export function startAnchorTimer(): void {
  const tick = anchorTickMs();
  const scope = globalThis as typeof globalThis & { [STARTED]?: boolean };
  if (tick === null || scope[STARTED]) return;
  scope[STARTED] = true;
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    networkDb()
      .then((db) => maybeAnchor(db))
      .catch((error: unknown) => console.error("Scheduled anchoring failed.", error))
      .finally(() => {
        running = false;
      });
  }, tick);
  // Never keep the process alive just for this timer.
  timer.unref();
}
