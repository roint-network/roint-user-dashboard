import { sessionWallet, type ApiKeyDoc } from "@/app/lib/api-keys";
import { networkDb } from "@/app/lib/network-db";

/** Revokes one of the signed-in wallet's keys; requests with it are refused from then on. */
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^k_[0-9A-Za-z]{10}$/.test(id)) return Response.json({ error: "Invalid key ID." }, { status: 400 });
  try {
    const db = await networkDb();
    const wallet = await sessionWallet(db, request);
    if (!wallet) return Response.json({ error: "Sign in with your wallet first." }, { status: 401 });
    const result = await db.collection<ApiKeyDoc>("api_keys").updateOne({ _id: id, owner: wallet, revokedAt: null }, { $set: { revokedAt: new Date() } });
    if (result.matchedCount === 0) return Response.json({ error: "Key not found." }, { status: 404 });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
