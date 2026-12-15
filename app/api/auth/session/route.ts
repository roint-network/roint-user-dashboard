import { sessionWallet } from "@/app/lib/api-keys";
import { networkDb } from "@/app/lib/network-db";

/** The wallet signed in with this browser, or null. */
export async function GET(request: Request) {
  try {
    const wallet = await sessionWallet(await networkDb(), request);
    return Response.json({ address: wallet }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ address: null }, { headers: { "Cache-Control": "no-store" } });
  }
}
