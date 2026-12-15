import "server-only";

// Pins open datasets to IPFS so anyone can fetch them by content address, independent of
// this server. Two interchangeable backends, chosen by environment:
//   IPFS_API_URL  a Kubo (go-ipfs) node's HTTP RPC, e.g. http://127.0.0.1:5001 (self-hosted, free)
//   PINATA_JWT    Pinata's pinning service (PINATA_API_URL overrides its endpoint)
// IPFS_GATEWAY sets the public gateway used for links (default https://ipfs.io).

export function ipfsConfigured(): boolean {
  return Boolean(process.env.IPFS_API_URL?.trim() || process.env.PINATA_JWT?.trim());
}

export function ipfsGateway(): string {
  return (process.env.IPFS_GATEWAY?.trim() || "https://ipfs.io").replace(/\/$/, "");
}

/** Adds and pins a file; returns its CIDv1. Throws if no backend is configured or it fails. */
export async function pinFile(name: string, content: Uint8Array): Promise<string> {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(content)], { type: "text/csv" }), name);
  const kubo = process.env.IPFS_API_URL?.trim();
  if (kubo) {
    const response = await fetch(`${kubo.replace(/\/$/, "")}/api/v0/add?cid-version=1&pin=true&quiet=true`, { method: "POST", body: form, signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`IPFS node answered HTTP ${response.status}.`);
    const result = (await response.json()) as { Hash?: string };
    if (!result.Hash) throw new Error("IPFS node returned no CID.");
    return result.Hash;
  }
  const jwt = process.env.PINATA_JWT?.trim();
  if (!jwt) throw new Error("No IPFS backend configured.");
  form.append("pinataMetadata", JSON.stringify({ name }));
  form.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));
  const endpoint = process.env.PINATA_API_URL?.trim() || "https://api.pinata.cloud/pinning/pinFileToIPFS";
  const response = await fetch(endpoint, { method: "POST", headers: { Authorization: `Bearer ${jwt}` }, body: form, signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Pinata answered HTTP ${response.status}.`);
  const result = (await response.json()) as { IpfsHash?: string };
  if (!result.IpfsHash) throw new Error("Pinata returned no CID.");
  return result.IpfsHash;
}
