import "server-only";

import type { Db } from "mongodb";
import type { SessionDoc } from "./network-db.ts";
import { DEFAULT_PROTOCOL, type Protocol } from "./sessions.ts";

/** A waiting session must be picked up within this time; then it expires. */
export const PICKUP_MS = 10 * 60 * 1000;
/** Extra time after the protocol ends for the node to deliver its recording. */
export const DELIVERY_GRACE_MS = 5 * 60 * 1000;
export const MAX_SESSIONS_PER_DAY = 30;

/** The protocol in force. SAMPLE_PROTOCOL="baseline,exposure,recovery" (seconds) shortens it for tests only. */
export function activeProtocol(): Protocol {
  const custom = process.env.SAMPLE_PROTOCOL?.split(",").map(Number);
  if (custom?.length === 3 && custom.every((value) => Number.isFinite(value) && value >= 5 && value <= 120)) {
    return { ...DEFAULT_PROTOCOL, baselineS: custom[0]!, exposureS: custom[1]!, recoveryS: custom[2]! };
  }
  return DEFAULT_PROTOCOL;
}

export function protocolMs(protocol: Protocol): number {
  return (protocol.baselineS + protocol.exposureS + protocol.recoveryS) * 1000;
}

/** Marks sessions that were never picked up, or never delivered, as expired / failed. */
export async function settleSessions(db: Db, filter: Partial<Pick<SessionDoc, "nodeId">> = {}) {
  const now = Date.now();
  const sessions = db.collection<SessionDoc>("sessions");
  await sessions.updateMany({ ...filter, status: "waiting", expiresAt: { $lt: new Date(now) } }, { $set: { status: "expired", failure: "The node didn't pick up the session within 10 minutes. Is it online with firmware 0.4?" } });
  const running = await sessions.find({ ...filter, status: "running" }, { projection: { startReceivedAt: 1, protocol: 1 } }).toArray();
  for (const session of running) {
    if (session.startReceivedAt && now - session.startReceivedAt.getTime() > protocolMs(session.protocol) + DELIVERY_GRACE_MS) {
      await sessions.updateOne({ _id: session._id, status: "running" }, { $set: { status: "failed", failure: "The node started but never delivered its recording (power or Wi-Fi dropped?)." } });
    }
  }
}

/** Public view of a session: everything except the code. Recordings included only when asked. */
export function publicSession(session: SessionDoc, withData = false) {
  return {
    id: session._id!.toHexString(),
    nodeId: session.nodeId,
    owner: session.owner,
    kind: session.kind,
    label: session.label,
    labelName: session.labelName,
    variant: session.variant,
    notes: session.notes,
    protocol: session.protocol,
    status: session.status,
    createdAt: session.createdAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    startedAt: session.startedAt?.toISOString() ?? null,
    startReceivedAt: session.startReceivedAt?.toISOString() ?? null,
    finishedAt: session.finishedAt?.toISOString() ?? null,
    firmware: session.firmware,
    city: session.city,
    country: session.country,
    countryCode: session.countryCode,
    failure: session.failure,
    dataHash: session.dataHash,
    result: session.result,
    channels: withData ? session.channels : undefined,
  };
}
