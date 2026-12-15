import { connection } from "next/server";
import { hiddenNodeIds } from "@/app/lib/demo-server";
import type { LiveUpload } from "@/app/lib/live";
import { toLiveUpload } from "@/app/lib/live-server";
import { networkDb, type NodeDoc, type ReadingDoc, type UploadDoc } from "@/app/lib/network-db";
import { isHex } from "@/app/lib/node-crypto";

/**
 * Signed uploads, newest first. ?limit (max 500), ?node=<id>, ?minutes=<n> for everything in a
 * recent window (live charts). Paging: ?page (1-based, adds `total` and `pages`) or ?before=<ISO>.
 * ?quality=valid|flagged filters by the upload's quality; ?origin=real|simulated by who sent it.
 */
export async function GET(request: Request) {
  await connection();
  const params = new URL(request.url).searchParams;
  const node = params.get("node");
  if (node && !isHex(node, 16)) return Response.json({ error: "Invalid node ID." }, { status: 400 });
  const limit = Math.min(500, Math.max(1, Number(params.get("limit")) || 50));
  const before = params.get("before") ? new Date(params.get("before")!) : null;
  const minutes = Number(params.get("minutes")) || 0;
  const page = params.has("page") ? Math.max(1, Math.floor(Number(params.get("page")) || 1)) : null;
  const quality = params.get("quality");
  if (before && Number.isNaN(before.getTime())) return Response.json({ error: "Invalid before time." }, { status: 400 });

  try {
    const db = await networkDb();
    const ts: Record<string, Date> = {};
    if (before) ts.$lt = before;
    if (minutes > 0) ts.$gte = new Date(Date.now() - Math.min(minutes, 24 * 60) * 60_000);
    const filter: Record<string, unknown> = { ...(node ? { nodeId: node } : {}), ...(Object.keys(ts).length ? { ts } : {}) };
    // Uploads processed before quality was stored on them have no `valid`; they count as neither.
    if (quality === "valid") filter.valid = true;
    else if (quality === "flagged") filter.valid = false;
    const origin = params.get("origin");
    if (origin === "simulated") filter.simulated = true;
    else if (origin === "real") filter.simulated = { $ne: true };
    if ((await hiddenNodeIds(db)).length) filter.simulated = { $ne: true };
    const collection = db.collection<UploadDoc>("uploads");
    const [docs, total] = await Promise.all([
      collection.find(filter, { sort: { ts: -1, _id: 1 }, skip: page ? (page - 1) * limit : 0, limit }).toArray(),
      page ? (Object.keys(filter).length ? collection.countDocuments(filter) : collection.estimatedDocumentCount()) : Promise.resolve(null),
    ]);
    const hashes = docs.map((doc) => doc._id);

    // Older uploads predate the stored summary, so rebuild theirs from the readings.
    const readings = await db
      .collection<ReadingDoc>("readings")
      .find({ uploadHash: { $in: hashes } }, { projection: { _id: 0, uploadHash: 1, sensor: 1, gpio: 1, adcRaw: 1, flag: 1, anchorId: 1 } })
      .toArray();
    const byHash = new Map<string, ReadingDoc[]>();
    for (const reading of readings) byHash.set(reading.uploadHash, [...(byHash.get(reading.uploadHash) ?? []), reading]);
    const nodes = docs.length
      ? await db.collection<NodeDoc>("nodes").find({ _id: { $in: [...new Set(docs.map((doc) => doc.nodeId))] } }, { projection: { city: 1, country: 1, countryCode: 1, name: 1, avatar: 1, verifiedAt: 1, simulated: 1 } }).toArray()
      : [];
    const place = new Map(nodes.map((item) => [item._id, item]));

    const uploads: LiveUpload[] = docs.map((doc) => {
      const rows = byHash.get(doc._id) ?? [];
      const sealed = rows.some((row) => row.anchorId);
      const where = place.get(doc.nodeId);
      if (doc.processedAt) return toLiveUpload(doc, sealed, where);
      return toLiveUpload(
        {
          ...doc,
          readings: rows.map((row) => ({ sensor: row.sensor, gpio: row.gpio, adcRaw: row.adcRaw })),
          flags: rows.map((row) => row.flag),
          valid: rows.length > 0 && rows.every((row) => row.flag === "ok"),
          city: where?.city ?? null,
          country: where?.country ?? null,
          countryCode: where?.countryCode ?? null,
        },
        sealed,
        where,
      );
    });
    return Response.json(
      { uploads, ...(page && total !== null ? { page, pageSize: limit, total, pages: Math.max(1, Math.ceil(total / limit)) } : {}) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read uploads.", error);
    return Response.json({ error: "The network database is unavailable." }, { status: 503 });
  }
}
