// Optional "verified node" check: the owner scans the node's QR sticker with a camera and
// takes two live photos (the device with its sticker, and where it's installed). A network
// operator reviews them; approved nodes get the blue tick. Shared by browser and server.

export const MAX_PHOTO_BYTES = 1_500_000;
export const PHOTO_KINDS = ["device", "placement"] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];

export type VerificationStatus = "none" | "pending" | "approved" | "rejected";

/** The QR sticker links to the node's public page, so a scan proves which node is in front of the camera. */
export function qrMatchesNode(qrText: string, nodeId: string): boolean {
  const id = nodeId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // nosemgrep: detect-non-literal-regexp -- the id is escaped on the line above
  return new RegExp(`/nodes/${id}(?:[/?#]|$)`).test(qrText.trim());
}

/** The exact text the owner's wallet signs; it binds the node, both photos, and the time. */
export function verificationMessage(nodeId: string, photoHashes: Record<PhotoKind, string>, issuedAt: string): string {
  return `ROInt.network node verification\nNode: ${nodeId}\nDevice photo: ${photoHashes.device}\nPlacement photo: ${photoHashes.placement}\nIssued: ${issuedAt}`;
}

/** JPEG files start with FF D8 FF; checked on the server before anything is stored. */
export function looksLikeJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}
