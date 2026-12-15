import { endSession, sessionCookie } from "@/app/lib/api-keys";
import { networkDb } from "@/app/lib/network-db";

export async function POST(request: Request) {
  await networkDb().then((db) => endSession(db, request)).catch(() => undefined);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie("", false, 0), "Cache-Control": "no-store" } });
}
