import { createHash } from "node:crypto";
import { Binary } from "mongodb";
import { isHex as isEvmHex, verifyMessage } from "viem";
import { networkDb, type ActivityDoc, type NodeDoc, type VerificationDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";
import { looksLikeJpeg, MAX_PHOTO_BYTES, PHOTO_KINDS, qrMatchesNode, verificationMessage, type PhotoKind } from "@/app/lib/verification";

const MAX_SKEW_MS = 10 * 60 * 1000;

function reply(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Where a node's verification stands. Public: the blue tick is public, and so is its status. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return reply(400, { error: "Invalid node ID." });
  try {
    const db = await networkDb();
    const node = await db.collection<NodeDoc>("nodes").findOne({ _id: id }, { projection: { verification: 1, verifiedAt: 1, status: 1 } });
    if (!node || node.status === "revoked") return reply(404, { error: "Node not found." });
    return reply(200, {
      status: node.verifiedAt ? "approved" : node.verification?.status ?? "none",
      verifiedAt: node.verifiedAt?.toISOString() ?? null,
      submittedAt: node.verification?.submittedAt.toISOString() ?? null,
      reviewedAt: node.verification?.reviewedAt?.toISOString() ?? null,
      note: node.verification?.status === "rejected" ? node.verification.note ?? null : null,
    });
  } catch (error) {
    console.error("Could not read verification.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}

/**
 * The owner submits a verification: the QR text their camera read from the node's sticker,
 * two live photos, and a wallet signature over the node, both photo hashes, and the time.
 * It waits for an operator's review; nothing is approved automatically.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isHex(id, 16)) return reply(400, { error: "Invalid node ID." });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PHOTO_BYTES * 2 + 64_000) return reply(413, { error: "The photos are too large." });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { error: "Send the photos as multipart form data." });
  }
  const issuedAt = form.get("issuedAt");
  const signature = form.get("signature");
  const qrText = form.get("qrText");
  const qrMethod = form.get("qrMethod");
  if (typeof issuedAt !== "string" || Number.isNaN(Date.parse(issuedAt)) || Math.abs(Date.now() - Date.parse(issuedAt)) > MAX_SKEW_MS) {
    return reply(400, { error: "This request has expired. Take the photos again." });
  }
  if (typeof signature !== "string" || !isEvmHex(signature)) return reply(400, { error: "A wallet signature is required." });
  if (typeof qrText !== "string" || !qrMatchesNode(qrText, id)) return reply(400, { error: "The scanned QR code isn't this node's sticker." });
  if (qrMethod !== "barcode-detector" && qrMethod !== "jsqr") return reply(400, { error: "Unknown scan method." });

  const photos: VerificationDoc["photos"] = [];
  const hashes = {} as Record<PhotoKind, string>;
  for (const kind of PHOTO_KINDS) {
    const file = form.get(kind);
    if (!(file instanceof Blob)) return reply(400, { error: `The ${kind} photo is missing.` });
    if (file.size > MAX_PHOTO_BYTES) return reply(413, { error: `The ${kind} photo is too large.` });
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!looksLikeJpeg(bytes)) return reply(400, { error: `The ${kind} photo must be a JPEG from the camera.` });
    hashes[kind] = createHash("sha256").update(bytes).digest("hex");
    photos.push({ kind, mime: "image/jpeg", bytes: bytes.length, sha256: hashes[kind], data: new Binary(Buffer.from(bytes)) });
  }
  if (hashes.device === hashes.placement) return reply(400, { error: "Take two different photos." });

  try {
    const db = await networkDb();
    const nodes = db.collection<NodeDoc>("nodes");
    const node = await nodes.findOne({ _id: id });
    if (!node || node.status === "revoked") return reply(404, { error: "Node not found." });
    if (node.verifiedAt) return reply(409, { error: "This node is already verified." });
    if (node.verification?.status === "pending") return reply(409, { error: "A verification is already waiting for review." });
    const ok = await verifyMessage({
      address: node.owner as `0x${string}`,
      message: verificationMessage(id, hashes, issuedAt),
      signature: signature as `0x${string}`,
    }).catch(() => false);
    if (!ok) return reply(401, { error: "Only the node's owner can request verification." });

    const now = new Date();
    await db.collection<VerificationDoc>("verifications").insertOne({
      nodeId: id,
      owner: node.owner,
      status: "pending",
      submittedAt: now,
      issuedAt: new Date(issuedAt),
      signature,
      qr: { text: qrText.slice(0, 300), method: qrMethod },
      photos,
      reviewedAt: null,
      reviewedBy: null,
      note: null,
    });
    await nodes.updateOne({ _id: id }, { $set: { verification: { status: "pending", submittedAt: now, reviewedAt: null, note: null } } });
    await db.collection<ActivityDoc>("activity").insertOne({ ts: now, kind: "joined", nodeId: id, text: "asked to be verified (camera check)", ref: null });
    return reply(200, { ok: true, status: "pending" });
  } catch (error) {
    console.error("Could not store verification.", error);
    return reply(503, { error: "The network database is unavailable." });
  }
}
