import "server-only";

import type { Db } from "mongodb";
import type { LiveActivity, LiveAnchor, LiveMessage, LiveUpload } from "./live.ts";
import { networkDb, type ActivityDoc, type AnchorDoc, type NodeDoc, type UploadDoc } from "./network-db.ts";
import { nodeIdentity } from "./node-identity.ts";

// One tailer per server process follows the database and fans new rows out to every open
// stream. Following the database (not just this process's uploads) keeps it correct when
// several server instances share one MongoDB, and works on a standalone MongoDB without
// change streams. Uploads handled by this process wake it immediately via notifyLive().

const POLL_MS = 1500;

type Listener = (message: LiveMessage) => void;

type Tailer = {
  listeners: Set<Listener>;
  timer: ReturnType<typeof setTimeout> | null;
  running: boolean;
  again: boolean;
  cursors: { upload: Date; activity: Date; anchor: Date } | null;
};

const globalForLive = globalThis as unknown as { __rointLive?: Tailer };
const tailer: Tailer = (globalForLive.__rointLive ??= { listeners: new Set(), timer: null, running: false, again: false, cursors: null });

export function toLiveUpload(doc: UploadDoc, sealed: boolean, node?: Pick<NodeDoc, "name" | "avatar" | "verifiedAt" | "simulated"> | null): LiveUpload {
  const identity = nodeIdentity({ id: doc.nodeId, name: node?.name, avatar: node?.avatar, verifiedAt: node?.verifiedAt });
  return {
    nodeName: identity.name,
    nodeAvatar: identity.avatar,
    nodeVerified: identity.verified,
    nodeSimulated: Boolean(doc.simulated ?? node?.simulated),
    hash: doc._id,
    ts: doc.ts.toISOString(),
    nodeId: doc.nodeId,
    city: doc.city ?? null,
    country: doc.country ?? null,
    countryCode: doc.countryCode ?? null,
    readings: doc.readings ?? [],
    flags: doc.flags ?? [],
    valid: doc.valid ?? false,
    reward: typeof doc.reward === "number" ? doc.reward : null,
    sealed,
  };
}

export function toLiveAnchor(doc: AnchorDoc): LiveAnchor {
  return {
    id: doc._id!.toHexString(),
    root: doc.root,
    uploads: doc.uploads,
    firstTs: doc.firstTs.toISOString(),
    lastTs: doc.lastTs.toISOString(),
    createdAt: doc.createdAt.toISOString(),
    status: doc.status,
    kind: doc.kind ?? "uploads",
    dataset: doc.dataset ?? null,
    model: doc.model ?? null,
    chainId: doc.chainId ?? null,
    txHash: doc.txHash,
    from: doc.from ?? null,
    blockNumber: doc.blockNumber ?? null,
    blockTime: doc.blockTime?.toISOString() ?? null,
    // Only a short, non-sensitive reason is shown publicly.
    error: doc.error ? doc.error.split("\n")[0]!.slice(0, 160) : null,
  };
}

async function poll(db: Db) {
  const now = new Date();
  // Start from "now" so a new stream only receives what happens after it connects.
  tailer.cursors ??= { upload: now, activity: now, anchor: now };
  const cursors = tailer.cursors;
  const [uploads, activity, anchors] = await Promise.all([
    db.collection<UploadDoc>("uploads").find({ processedAt: { $gt: cursors.upload } }, { sort: { processedAt: 1 }, limit: 200 }).toArray(),
    db
      .collection<ActivityDoc>("activity")
      .find({ ts: { $gt: cursors.activity }, kind: { $ne: "upload" } }, { sort: { ts: 1 }, limit: 100 })
      .toArray(),
    db.collection<AnchorDoc>("anchors").find({ createdAt: { $gt: cursors.anchor } }, { sort: { createdAt: 1 }, limit: 20 }).toArray(),
  ]);
  const messages: LiveMessage[] = [];
  const names = uploads.length
    ? new Map((await db.collection<NodeDoc>("nodes").find({ _id: { $in: [...new Set(uploads.map((doc) => doc.nodeId))] } }, { projection: { name: 1, avatar: 1, verifiedAt: 1 } }).toArray()).map((node) => [node._id, node]))
    : new Map<string, NodeDoc>();
  for (const doc of uploads) {
    cursors.upload = doc.processedAt!;
    messages.push({ type: "upload", data: toLiveUpload(doc, false, names.get(doc.nodeId)) });
  }
  for (const doc of activity) {
    cursors.activity = doc.ts;
    messages.push({ type: "activity", data: { ts: doc.ts.toISOString(), kind: doc.kind as LiveActivity["kind"], nodeId: doc.nodeId, text: doc.text, ref: doc.ref } });
  }
  for (const doc of anchors) {
    cursors.anchor = doc.createdAt;
    messages.push({ type: "anchor", data: toLiveAnchor(doc) });
  }
  for (const message of messages) for (const listener of tailer.listeners) listener(message);
}

async function tick() {
  tailer.timer = null;
  if (tailer.listeners.size === 0) return;
  if (tailer.running) {
    tailer.again = true;
    return;
  }
  tailer.running = true;
  try {
    await poll(await networkDb());
  } catch (error) {
    console.error("Live stream poll failed.", error);
  } finally {
    tailer.running = false;
  }
  if (tailer.listeners.size === 0) return;
  schedule(tailer.again ? 0 : POLL_MS);
  tailer.again = false;
}

function schedule(delay: number) {
  if (tailer.timer) clearTimeout(tailer.timer);
  tailer.timer = setTimeout(() => void tick(), delay);
}

/** Subscribes to new uploads, activity, and batches. Returns the unsubscribe function. */
export function subscribeLive(listener: Listener): () => void {
  tailer.listeners.add(listener);
  if (tailer.listeners.size === 1) {
    tailer.cursors = null;
    schedule(0);
  }
  return () => {
    tailer.listeners.delete(listener);
    if (tailer.listeners.size === 0 && tailer.timer) {
      clearTimeout(tailer.timer);
      tailer.timer = null;
    }
  };
}

/** Called after an upload is stored so open streams get it without waiting for the next poll. */
export function notifyLive() {
  if (tailer.listeners.size > 0) schedule(0);
}
