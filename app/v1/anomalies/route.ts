import { networkAnomalies, nodeMeta } from "@/app/lib/anomaly-server";
import { hiddenNodeIds } from "@/app/lib/demo-server";
import { networkDb } from "@/app/lib/network-db";
import { fail, ok, place, preflight } from "@/app/lib/v1";

export const OPTIONS = preflight;

/**
 * Unusual air right now, across the network (air-anomaly module): every node and sensor whose
 * latest readings are anomalous, strongest first. ?all=true includes the ones that are normal.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const all = params.get("all") === "true";
  const origin = params.get("origin") ?? "all";
  if (!["all", "real", "simulated"].includes(origin)) return fail(400, "origin must be real, simulated, or all.");
  try {
    const db = await networkDb();
    const hidden = new Set(await hiddenNodeIds(db));
    const states = (await networkAnomalies(db)).filter((state) => (all || state.anomalous) && !hidden.has(state.node));
    const meta = await nodeMeta(db, [...new Set(states.map((state) => state.node))]);
    const rows = states
      .map((state) => ({ state, node: meta.get(state.node) }))
      .filter(({ node }) => node && node.status !== "revoked" && (origin === "all" || (origin === "simulated") === Boolean(node.simulated)))
      .sort((a, b) => Number(b.state.anomalous) - Number(a.state.anomalous) || b.state.z - a.state.z)
      .map(({ state, node }) => ({ ...state, name: node!.name ?? state.node, avatar: node!.avatar ?? null, simulated: Boolean(node!.simulated), place: place(node!) }));
    return ok(rows, undefined, 15);
  } catch {
    return fail(503, "The network database is unavailable.");
  }
}
