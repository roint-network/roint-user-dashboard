import { networkInterfaces } from "node:os";

/**
 * The URL a node should upload to. A board can't reach "localhost", so in local
 * development we suggest this computer's LAN address. ROINT_PUBLIC_SERVER_URL overrides it.
 */
export async function GET(request: Request) {
  const configured = process.env.ROINT_PUBLIC_SERVER_URL?.trim();
  if (configured) return Response.json({ serverUrl: configured.replace(/\/+$/, ""), source: "configured" });

  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const [hostname, port] = host.split(":");
  if (hostname !== "localhost" && hostname !== "127.0.0.1") {
    return Response.json({ serverUrl: `${url.protocol}//${host}`, source: "request" });
  }

  const lan = Object.values(networkInterfaces())
    .flat()
    .find((address) => address && address.family === "IPv4" && !address.internal);
  if (!lan) return Response.json({ serverUrl: null, source: "none" });
  return Response.json({ serverUrl: `http://${lan.address}${port ? `:${port}` : ""}`, source: "lan" });
}
