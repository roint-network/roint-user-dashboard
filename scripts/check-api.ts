// Contract check for the ROInt Open API: calls every /v1 endpoint on a running server (real data,
// including simulated nodes) and validates each response against the OpenAPI spec.
//   npm run test:api            (SIM_BASE / API_BASE default http://localhost:3000)

import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { privateKeyToAccount } from "viem/accounts";
import { createSiweMessage } from "viem/siwe";

const BASE = (process.env.API_BASE ?? "http://localhost:3000").replace(/\/$/, "");
const spec = JSON.parse(readFileSync("app/lib/openapi-v1.json", "utf8")) as { paths: Record<string, Record<string, { responses: Record<string, { content?: Record<string, unknown>; $ref?: string }> }>> };
const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });
ajv.addSchema({ ...spec, $id: "spec" });

const pointer = (path: string) => path.replace(/~/g, "~0").replace(/\//g, "~1");
let failures = 0;
let checks = 0;
let apiKey: string | null = null;
const fail = (message: string) => {
  failures += 1;
  console.log(`FAIL  ${message}`);
};

/** Validates one call against the spec's response schema for that path, method, and status. */
async function check(method: "get" | "post", template: string, url: string, expected: number, body?: unknown) {
  checks += 1;
  const auth: Record<string, string> = apiKey ? { "X-API-Key": apiKey } : {};
  const response = await fetch(`${BASE}/v1${url}`, body === undefined ? { method: method.toUpperCase(), headers: auth } : { method: "POST", headers: { "Content-Type": "application/json", ...auth }, body: JSON.stringify(body) });
  const label = `${method.toUpperCase()} /v1${url}`;
  if (response.status !== expected) {
    failures += 1;
    console.log(`FAIL  ${label}: status ${response.status}, expected ${expected} ${(await response.text()).slice(0, 160)}`);
    return null;
  }
  if (expected < 400 && !response.headers.get("x-ratelimit-remaining")) fail(`${label}: missing X-RateLimit headers`);
  if (response.headers.get("access-control-allow-origin") !== "*") {
    failures += 1;
    console.log(`FAIL  ${label}: missing CORS header`);
  }
  const operation = spec.paths[template]?.[method];
  const declared = operation?.responses[String(expected)];
  if (!declared) {
    failures += 1;
    console.log(`FAIL  ${label}: ${expected} not documented for ${template}`);
    return null;
  }
  if (response.headers.get("content-type")?.includes("text/csv")) {
    console.log(`PASS  ${label} (CSV, ${(await response.text()).split("\n").length - 1} lines)`);
    return null;
  }
  const json = (await response.json()) as Record<string, unknown>;
  const ref = declared.$ref
    ? `spec${declared.$ref}/content/application~1json/schema`
    : `spec#/paths/${pointer(template)}/${method}/responses/${expected}/content/application~1json/schema`;
  const validate = ajv.compile({ $ref: ref });
  if (!validate(json)) {
    failures += 1;
    console.log(`FAIL  ${label}: ${ajv.errorsText(validate.errors?.slice(0, 3))}`);
  } else {
    const data = json.data as unknown;
    console.log(`PASS  ${label}${Array.isArray(data) ? ` (${data.length} items${json.page ? `, ${(json.page as { total: number }).total} total` : ""})` : ""}`);
  }
  return json;
}

const first = <T>(json: Record<string, unknown> | null) => ((json?.data as T[] | undefined) ?? [])[0];

// Free API key: sign in with a throwaway wallet (EIP-4361), create a key, use it for every check.
const wallet = privateKeyToAccount(`0x${randomBytes(32).toString("hex")}`);
const post = (path: string, body: unknown, cookie = "") => fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const { nonce } = (await (await post("/api/auth/nonce", {})).json()) as { nonce: string };
const message = createSiweMessage({ domain: new URL(BASE).host, address: wallet.address, statement: "Sign in to ROInt.network to manage API keys.", uri: BASE, version: "1", chainId: 9990, nonce, issuedAt: new Date() });
const signedIn = await post("/api/auth/siwe", { message, signature: await wallet.signMessage({ message }) });
const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? "";
checks += 1;
if (signedIn.status !== 200 || !cookie.startsWith("roint_session=")) fail(`sign-in: ${signedIn.status}`);
else console.log("PASS  Sign-In with Ethereum → session cookie");
checks += 1;
const replay = await post("/api/auth/siwe", { message, signature: await wallet.signMessage({ message }) });
if (replay.status !== 401) fail(`replayed sign-in message: ${replay.status}`);
else console.log("PASS  a sign-in message can't be replayed (nonce used)");
const created = (await (await post("/api/keys", { name: "contract check" }, cookie)).json()) as { id?: string; key?: string };
checks += 1;
if (!created.key) fail("create key");
else {
  apiKey = created.key;
  console.log(`PASS  created API key ${created.key.slice(0, 12)}… (shown once)`);
}

await check("get", "/", "/", 200);
await check("get", "/network", "/network", 200);
await check("get", "/contracts", "/contracts", 200);
const nodes = await check("get", "/nodes", "/nodes?limit=5", 200);
await check("get", "/nodes", "/nodes?origin=real", 200);
await check("get", "/nodes", "/nodes?origin=simulated&country=NP&sensor=MQ-3", 200);
await check("get", "/nodes", "/nodes?origin=nope", 400);
const node = first<{ id: string; owner: string }>(nodes);
if (node) {
  await check("get", "/nodes/{id}", `/nodes/${node.id}`, 200);
  await check("get", "/nodes/{id}/readings", `/nodes/${node.id}/readings?limit=20`, 200);
  await check("get", "/nodes/{id}/readings", `/nodes/${node.id}/readings?from=2026-01-01T00:00:00Z&to=2026-02-01T00:00:00Z`, 400);
  await check("get", "/nodes/{id}/uptime", `/nodes/${node.id}/uptime?range=24h`, 200);
}
await check("get", "/nodes/{id}", "/nodes/zz", 400);
await check("get", "/nodes/{id}", "/nodes/0000000000000000", 404);
const uploads = await check("get", "/uploads", "/uploads?limit=5&quality=valid", 200);
await check("get", "/uploads", "/uploads?origin=real&limit=3", 200);
const upload = first<{ hash: string }>(uploads);
if (upload) await check("get", "/uploads/{hash}", `/uploads/${upload.hash}`, 200);
const commitments = await check("get", "/commitments", "/commitments?limit=5", 200);
await check("get", "/commitments", "/commitments?kind=dataset", 200);
const commitment = first<{ id: string }>(commitments);
if (commitment) await check("get", "/commitments/{id}", `/commitments/${commitment.id}`, 200);
const datasets = await check("get", "/datasets", "/datasets", 200);
const dataset = first<{ day: string }>(datasets);
if (dataset) await check("get", "/datasets/{day}", `/datasets/${dataset.day}`, 200);
if (dataset) {
  await check("get", "/datasets/{day}/card", `/datasets/${dataset.day}/card`, 200);
  checks += 1;
  const parquet = await fetch(`${BASE}/v1/datasets/${dataset.day}?format=parquet`, { headers: apiKey ? { "X-API-Key": apiKey } : {} });
  const bytes = new Uint8Array(await parquet.arrayBuffer());
  const magic = String.fromCharCode(...bytes.slice(0, 4)) + String.fromCharCode(...bytes.slice(-4));
  if (parquet.status !== 200 || magic !== "PAR1PAR1" || !parquet.headers.get("x-roint-csv-sha256")) fail(`GET /v1/datasets/${dataset.day}?format=parquet: ${parquet.status} ${magic}`);
  else console.log(`PASS  GET /v1/datasets/${dataset.day}?format=parquet (${bytes.length} bytes, valid Parquet)`);
  await check("get", "/datasets/{day}", `/datasets/${dataset.day}?format=xlsx`, 400);
}
const sessions = await check("get", "/sessions", "/sessions?limit=5", 200);
await check("get", "/sessions", "/sessions?status=calibrated&origin=simulated&limit=3", 200);
const session = first<{ id: string }>(sessions);
if (session) await check("get", "/sessions/{id}", `/sessions/${session.id}`, 200);
await check("get", "/events", "/events?limit=5&labelled=true", 200);
const epochs = await check("get", "/rewards/epochs", "/rewards/epochs", 200);
const epoch = first<{ number: number }>(epochs);
if (epoch) await check("get", "/rewards/epochs/{number}", `/rewards/epochs/${epoch.number}`, 200);
await check("get", "/rewards/{address}", `/rewards/${node?.owner ?? "0x1111111111111111111111111111111111111111"}`, 200);
await check("get", "/rewards/{address}", "/rewards/0x123", 400);
await check("get", "/models", "/models", 200);
await check("get", "/models/{id}", "/models/smell-events", 200);
await check("get", "/models/{id}", "/models/nope", 404);
await check("post", "/models/{id}/predict", "/models/smell-events/predict", 200, { features: [0.6, 0.4, 2.8, 0.1] });
await check("post", "/models/{id}/predict", "/models/smell-events/predict", 400, { features: [1, 2] });
// air-anomaly: network now, a node's state, a submitted series, and its on-chain commitment.
await check("get", "/anomalies", "/anomalies", 200);
await check("get", "/anomalies", "/anomalies?all=true&origin=simulated", 200);
await check("get", "/models/{id}", "/models/air-anomaly", 200);
if (node) await check("post", "/models/{id}/predict", "/models/air-anomaly/predict", 200, { node: node.id });
const quiet = Array.from({ length: 90 }, (_, minute) => ({ ts: minute * 60_000, raw: 900 + (minute % 5) - 2 }));
const smelly = await check("post", "/models/{id}/predict", "/models/air-anomaly/predict", 200, { readings: [...quiet, ...Array.from({ length: 20 }, (_, i) => ({ ts: (90 + i) * 60_000, raw: 1500 }))] });
checks += 1;
const judged = (smelly?.data as { now?: { anomalous: boolean } } | undefined)?.now;
if (!judged?.anomalous) fail("air-anomaly flags a clear rise in a submitted series");
else console.log("PASS  air-anomaly flags a clear rise in a submitted series");
await check("post", "/models/{id}/predict", "/models/air-anomaly/predict", 400, { readings: [{ ts: "x", raw: -1 }] });
await check("get", "/commitments", "/commitments?kind=model", 200);

// Key lifecycle and limits.
const keyed = await fetch(`${BASE}/v1/network`, { headers: { "X-API-Key": apiKey ?? "" } });
checks += 1;
if (keyed.headers.get("x-roint-tier") !== "free" || keyed.headers.get("x-ratelimit-limit") !== "300") fail(`key tier: ${keyed.headers.get("x-roint-tier")} ${keyed.headers.get("x-ratelimit-limit")}`);
else console.log("PASS  requests with the key get the free tier (300/min)");
apiKey = `roint_${"x".repeat(32)}`;
await check("get", "/network", "/network", 401);
const listed = (await (await fetch(`${BASE}/api/keys`, { headers: { cookie } })).json()) as { keys?: { id: string; usage: { requests: number }[] }[] };
const usage = listed.keys?.[0]?.usage.at(-1)?.requests ?? 0;
checks += 1;
if (usage < 20) fail(`usage counted: ${usage}`);
else console.log(`PASS  usage is counted per key (${usage} requests today)`);
await fetch(`${BASE}/api/keys/${created.id}`, { method: "DELETE", headers: { cookie } });
apiKey = created.key ?? null;
await check("get", "/network", "/network", 401);
apiKey = null;
// Anonymous: use up the per-minute allowance (shared by this machine), then expect 429.
let limited: Response | null = null;
// 70 > 2 × 30: even if the burst crosses a minute boundary, one window goes over.
for (let i = 0; i < 70 && !limited; i += 1) {
  const response = await fetch(`${BASE}/v1/network`);
  if (response.status === 429) limited = response;
}
checks += 1;
if (!limited || !limited.headers.get("retry-after")) fail("anonymous callers are rate limited with Retry-After");
else console.log(`PASS  anonymous limit enforced: 429, Retry-After ${limited.headers.get("retry-after")} s`);

console.log(`\n${checks - failures}/${checks} checks passed.`);
process.exitCode = failures ? 1 : 0;
