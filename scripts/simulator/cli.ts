// ROInt node simulator: simulated ROInt Nodes that use only the public network APIs, exactly
// like real boards. Each node has its own P-256 device key (signs uploads and session data),
// each owner its own wallet key (signs claims, sessions, labels). Everything downstream —
// quality, events, Merkle batches, on-chain registration, sessions and their gates — is
// computed by the real server. Simulated nodes are marked as such; their tROINT is off-chain only and never claimable.
//
//   npm run sim -- seed [--nodes 60] [--hours 24] [--step 60]   register nodes, backfill history
//   npm run sim -- run [--interval 30]                          live uploads while the demo network is on (Ctrl-C to stop)
//   npm run sim -- sessions [--per-node 12]                     calibrate, then record samples
//   npm run sim -- label                                        owners name their smell events
//   npm run sim -- status | remove
//
// State (device and wallet keys of simulated nodes only) lives in .simulator/ (git-ignored).

import { createHash, createPrivateKey, generateKeyPairSync, randomBytes, sign, type KeyObject } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { privateKeyToAccount } from "viem/accounts";
import { labelsFor, type SensorName } from "../../app/lib/sessions.ts";
import { NODE_AVATARS } from "../../app/lib/node-identity.ts";
import { between, pick, rawReading, pinMv, rng, sessionChannel, type Episode, type Sensor } from "./signal.ts";
import { planNodeEpisodes } from "./episodes.ts";
import { CITIES, CUSTOM_SAMPLES } from "./world.ts";

const BASE = (process.env.SIM_BASE ?? "http://localhost:3000").replace(/\/$/, "");
const DIR = ".simulator";
const STATE = `${DIR}/state.json`;
const FIRMWARE = "0.4.1-node";
const PINS: Record<Sensor, number> = { "MQ-135": 34, "MQ-3": 35 };

type SimNode = {
  id: string;
  publicKey: string;
  devicePem: string;
  owner: number;
  city: number;
  name: string;
  avatar: string;
  sensors: Sensor[];
  purpose: "environment" | "samples" | "both";
  base: Partial<Record<Sensor, number>>;
  sensitivity: number;
  seed: number;
  bootId: string;
  bootAt: number;
  seq: number;
  lastAt: number;
  episodes: Episode[];
  calibrated: { blank: boolean; reference: boolean };
  sessions: number;
};
type State = { wallets: string[]; nodes: SimNode[] };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const hex = (bytes: number) => randomBytes(bytes).toString("hex");

function load(): State {
  return existsSync(STATE) ? (JSON.parse(readFileSync(STATE, "utf8")) as State) : { wallets: [], nodes: [] };
}
function save(state: State) {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(STATE, JSON.stringify(state));
}

const keys = new Map<string, KeyObject>();
function deviceSign(node: SimNode, data: string): string {
  let key = keys.get(node.id);
  if (!key) keys.set(node.id, (key = createPrivateKey(node.devicePem)));
  return sign("sha256", Buffer.from(data), { key, dsaEncoding: "der" }).toString("hex");
}

/** One API call. A server that is restarting or unreachable gives status 0, never a crash. */
async function call(path: string, body?: unknown, headers: Record<string, string> = {}) {
  try {
    const response = await fetch(`${BASE}${path}`, body === undefined ? undefined : { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
    const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: response.status, json };
  } catch {
    return { status: 0, json: {} as Record<string, unknown> };
  }
}

function signedBody(node: SimNode, path: string, payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  return call(path, body, { "X-ROInt-Signature": deviceSign(node, body) });
}

function flag(name: string, fallback: number): number {
  const index = process.argv.indexOf(`--${name}`);
  return index > 0 ? Number(process.argv[index + 1]) : fallback;
}

// ------------------------------------------------------------------ episodes and readings

/** Smell episodes for a node between two times (see episodes.ts). */
function planEpisodes(node: SimNode, from: number, to: number): Episode[] {
  return planNodeEpisodes({ seed: node.seed, city: node.city, sensors: node.sensors, sensitivity: node.sensitivity }, from, to);
}

function readingsAt(node: SimNode, ms: number) {
  const city = CITIES[node.city]!;
  const noise = rng(node.seed + Math.floor(ms / 1000));
  const drift = 0.04 * Math.sin(ms / (9 * 86_400_000) + node.seed);
  return node.sensors.map((sensor) => {
    const raw = rawReading({ ms, base: node.base[sensor]!, sensor, utcOffset: city.utcOffset, traffic: city.traffic, episodes: node.episodes, drift, noise });
    return { sensor, gpio: PINS[sensor], adc_raw: raw, adc_pin_mv: pinMv(raw) };
  });
}

/** One signed upload measured at `ms` (in the past when backfilling, like the offline buffer). */
async function upload(node: SimNode, ms: number) {
  // Rare restarts keep run histories realistic (mostly clean power-ons, the odd brownout).
  const random = rng(node.seed + Math.floor(ms / 60_000));
  let reason: string | undefined;
  if (node.seq > 0 && random() < 1 / 2500) {
    node.bootId = hex(8);
    node.bootAt = ms - 75_000;
    reason = random() < 0.8 ? "power_on" : "brownout";
  }
  node.seq += 1;
  const body = JSON.stringify({
    node_id: node.id,
    boot_id: node.bootId,
    seq: node.seq,
    uptime_ms: Math.max(0, Math.min(2 ** 32 - 1, Math.round(ms - node.bootAt))),
    firmware: FIRMWARE,
    rssi: -45 - Math.round(random() * 30),
    ...(reason || node.seq === 1 ? { reset_reason: reason ?? "power_on" } : {}),
    measured_at: Math.round(ms),
    readings: readingsAt(node, ms),
  });
  const result = await call("/api/ingest", body, { "X-ROInt-Signature": deviceSign(node, body) });
  if (result.status === 200) node.lastAt = ms;
  return result;
}

// ------------------------------------------------------------------ commands

async function seed() {
  const state = load();
  const count = flag("nodes", 60);
  const hours = Math.min(23.5, flag("hours", 24));
  const step = Math.max(10, flag("step", 60)) * 1000;
  const random = rng(Date.now() % 100000);
  while (state.wallets.length < Math.ceil(count * 0.65)) state.wallets.push(`0x${hex(32)}`);

  console.log(`Registering ${count - state.nodes.length} simulated nodes with ${BASE}…`);
  for (let i = state.nodes.length; i < count; i += 1) {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    const jwk = publicKey.export({ format: "jwk" });
    const pub = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, "base64url"), Buffer.from(jwk.y!, "base64url")]).toString("hex");
    const id = createHash("sha256").update(Buffer.from(pub, "hex")).digest("hex").slice(0, 16);
    const cityIndex = i % CITIES.length;
    const city = CITIES[cityIndex]!;
    const sensors: Sensor[] = random() < 0.45 ? ["MQ-135", "MQ-3"] : random() < 0.6 ? ["MQ-135"] : ["MQ-3"];
    const roll = random();
    const node: SimNode = {
      id,
      publicKey: pub,
      devicePem: privateKey.export({ format: "pem", type: "pkcs8" }).toString(),
      owner: Math.floor(random() * state.wallets.length),
      city: cityIndex,
      name: `${city.slug}-sim-${String(Math.floor(i / CITIES.length) + 1).padStart(2, "0")}`.slice(0, 24),
      avatar: pick(random, NODE_AVATARS).id,
      sensors,
      purpose: roll < 0.6 ? "environment" : roll < 0.75 ? "samples" : "both",
      base: { "MQ-135": Math.round(between(random, [700, 1500])), "MQ-3": Math.round(between(random, [250, 700])) },
      sensitivity: between(random, [0.6, 1.5]),
      seed: Math.floor(random() * 1e9),
      bootId: hex(8),
      bootAt: Date.now() - hours * 3_600_000 - 90_000,
      seq: 0,
      lastAt: 0,
      episodes: [],
      calibrated: { blank: false, reference: false },
      sessions: 0,
    };
    const owner = privateKeyToAccount(state.wallets[node.owner] as `0x${string}`);
    const { json: challengeJson } = await call("/api/nodes/challenge", {});
    const challenge = String(challengeJson.challenge);
    const result = await call("/api/nodes/register", {
      nodeId: id,
      publicKey: pub,
      board: "esp32",
      chip: "ESP32-D0WD-V3",
      firmware: FIRMWARE,
      sensors: sensors.map((sensor) => ({ sensor, pin: PINS[sensor] })),
      challenge,
      deviceSignature: deviceSign(node, `roint-node-challenge:${challenge}`),
      owner: owner.address,
      ownerSignature: await owner.signMessage({ message: `ROInt.network node ownership\nNode: ${id}\nChallenge: ${challenge}` }),
      name: node.name,
      avatar: node.avatar,
      purpose: node.purpose,
      simulated: true,
      location: { city: city.city, country: city.country, countryCode: city.countryCode, lat: city.lat + (random() - 0.5) * 0.08, lon: city.lon + (random() - 0.5) * 0.08 },
    });
    if (result.status !== 200) throw new Error(`Registering ${node.name} failed: ${result.status} ${JSON.stringify(result.json)}`);
    state.nodes.push(node);
    save(state);
  }

  const from = Date.now() - hours * 3_600_000;
  const to = Date.now() - 30_000;
  console.log(`Backfilling ${hours} h at one upload per ${step / 1000} s for ${state.nodes.length} nodes (signed, dated by measured_at)…`);
  let sent = 0;
  let failed = 0;
  const started = Date.now();
  const queue = [...state.nodes];
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      for (let node = queue.shift(); node; node = queue.shift()) {
        node.episodes = [...node.episodes.filter((episode) => episode.end > from - 3_600_000), ...planEpisodes(node, Math.max(from, node.lastAt), to + 2 * 3_600_000)];
        for (let ms = Math.max(from, node.lastAt + step); ms < to; ms += step) {
          const result = await upload(node, ms);
          if (result.status === 200) sent += 1;
          else failed += 1;
        }
        process.stdout.write(`\r  ${sent.toLocaleString()} uploads, ${failed} refused · ${Math.round((Date.now() - started) / 1000)} s`);
      }
    }),
  );
  save(state);
  console.log(`\nDone. ${state.nodes.length} simulated nodes, ${sent.toLocaleString()} uploads. Now: npm run sim -- run`);
}

async function run() {
  const state = load();
  if (state.nodes.length === 0) throw new Error("No simulated nodes yet. Run: npm run sim -- seed");
  const interval = Math.max(10, flag("interval", 30)) * 1000;
  console.log(`Live: ${state.nodes.length} simulated nodes uploading every ${interval / 1000} s. Ctrl-C to stop.`);
  let ticks = 0;
  let paused = false;
  for (;;) {
    // The demo network switch (Admin → Settings): while it is off, the simulator stays idle.
    const demo = await fetch(`${BASE}/api/config`).then((response) => response.json() as Promise<{ demoNetwork?: boolean }>).then((config) => config.demoNetwork === true).catch(() => !paused);
    if (!demo) {
      if (!paused) console.log("Demo network is off (Admin → Settings): idle until it is turned on.");
      paused = true;
      await sleep(60_000);
      continue;
    }
    if (paused) console.log("Demo network is on: uploading again.");
    paused = false;
    const round = Date.now();
    for (const node of state.nodes) {
      if (busy.has(node.id)) continue; // recording a sample session: environment uploads pause
      if (node.episodes.every((episode) => episode.end < round)) node.episodes = planEpisodes(node, round, round + 3 * 3_600_000);
      await upload(node, Date.now());
      await sleep(interval / state.nodes.length / 2);
    }
    ticks += 1;
    if (ticks % 10 === 0) save(state);
    await sleep(Math.max(0, interval - (Date.now() - round)));
  }
}

const busy = new Set<string>();

/** Upload every 5 s until the reply carries the session, then record in real time and deliver. */
async function recordSession(state: State, node: SimNode, kind: "blank" | "reference" | "sample", label: string, peaks: Partial<Record<Sensor, number>>) {
  const owner = privateKeyToAccount(state.wallets[node.owner] as `0x${string}`);
  // Firmware resumes regular uploads right after delivering, so the node is online again.
  await upload(node, Date.now());
  const start = async () => {
    const issuedAt = new Date().toISOString();
    return call("/api/sessions", {
      nodeId: node.id,
      kind,
      label,
      issuedAt,
      signature: await owner.signMessage({ message: `ROInt.network sample session\nNode: ${node.id}\nKind: ${kind}\nLabel: ${label}\nIssued: ${issuedAt}` }),
    });
  };
  let started = await start();
  if (started.status === 409 && /in progress/.test(String(started.json.error))) {
    // A stale session (e.g. the simulator was stopped mid-recording): the owner cancels it, as in the app.
    const { json } = await call(`/api/sessions?node=${node.id}&limit=5`);
    for (const open of ((json.sessions as { id: string; status: string }[] | undefined) ?? []).filter((item) => item.status === "waiting" || item.status === "running")) {
      const issuedAt = new Date().toISOString();
      await call(`/api/sessions/${open.id}/cancel`, { issuedAt, signature: await owner.signMessage({ message: `ROInt.network cancel sample session\nSession: ${open.id}\nIssued: ${issuedAt}` }) });
    }
    started = await start();
  }
  if (started.status !== 200) return { ok: false, reason: `start ${started.status}: ${String(started.json.error ?? "")}` };
  busy.add(node.id);
  try {
    let command: Record<string, number | string> | null = null;
    for (let i = 0; i < 24 && !command; i += 1) {
      const reply = await upload(node, Date.now());
      command = (reply.json.session as Record<string, number | string> | undefined) ?? null;
      if (!command) await sleep(5000);
    }
    if (!command) return { ok: false, reason: "not picked up" };
    const uptimeStart = Math.round(Date.now() - node.bootAt);
    const ack = await signedBody(node, `/api/sessions/${command.id}/start`, { node_id: node.id, session_id: command.id, code: command.code, boot_id: node.bootId, firmware: FIRMWARE, uptime_ms: uptimeStart, started_at: Date.now() });
    if (ack.status !== 200) return { ok: false, reason: `ack ${ack.status}` };
    const protocol = { baseline_s: Number(command.baseline_s), exposure_s: Number(command.exposure_s), recovery_s: Number(command.recovery_s) };
    const total = protocol.baseline_s + protocol.exposure_s + protocol.recovery_s;
    await sleep(total * 1000 + 1500);
    const channels = node.sensors.map((sensor, index) => ({ sensor, gpio: PINS[sensor], ...sessionChannel(peaks[sensor] ?? 0, protocol, node.seed + node.sessions * 7 + index) }));
    const data = await signedBody(node, `/api/sessions/${command.id}/data`, {
      node_id: node.id,
      session_id: command.id,
      code: command.code,
      boot_id: node.bootId,
      firmware: FIRMWARE,
      interval_ms: Number(command.interval_ms),
      uptime_start_ms: uptimeStart,
      uptime_end_ms: uptimeStart + total * 1000,
      channels,
    });
    node.sessions += 1;
    return { ok: data.status === 200 && data.json.passed === true, reason: String(data.json.status ?? data.json.error ?? data.status) };
  } finally {
    busy.delete(node.id);
  }
}

async function sessions() {
  const state = load();
  const perNode = flag("per-node", 12);
  const nodes = state.nodes.filter((node) => node.purpose !== "environment");
  console.log(`Sample sessions on ${nodes.length} simulated nodes (real time: ~4 min each, nodes in parallel)…`);
  void run().catch(() => undefined); // keep every node online meanwhile
  await sleep(5000);
  await Promise.all(
    nodes.map(async (node, index) => {
      await sleep(index * 3000);
      const random = rng(node.seed + 99);
      const offered = labelsFor(node.sensors as SensorName[]);
      const steps: { kind: "blank" | "reference" | "sample"; label: string; peaks: Partial<Record<Sensor, number>> }[] = [];
      if (!node.calibrated.blank) steps.push({ kind: "blank", label: "blank", peaks: {} });
      if (!node.calibrated.reference) steps.push({ kind: "reference", label: "reference-ethanol", peaks: { "MQ-3": 0.9 * node.sensitivity, "MQ-135": 0.3 * node.sensitivity } });
      while (steps.length < perNode + 2 - Number(node.calibrated.blank) - Number(node.calibrated.reference)) {
        if (random() < 0.12) {
          const name = pick(random, CUSTOM_SAMPLES);
          steps.push({ kind: "sample", label: `custom:${name}`, peaks: { "MQ-3": between(random, [0.1, 0.6]) * node.sensitivity, "MQ-135": between(random, [0.08, 0.4]) * node.sensitivity } });
          continue;
        }
        const label = pick(random, offered);
        const peak = (sensor: Sensor) => (label.detect[sensor] === "strong" ? between(random, [0.4, 1.2]) : label.detect[sensor] === "weak" ? between(random, [0.08, 0.16]) : 0.003) * node.sensitivity;
        // About one in twenty is a careless recording (sample kept too far away): the gates reject it.
        const careless = random() < 0.05;
        steps.push({ kind: "sample", label: label.id, peaks: careless ? {} : Object.fromEntries(node.sensors.map((sensor) => [sensor, peak(sensor)])) });
      }
      for (const step of steps) {
        const result = await recordSession(state, node, step.kind, step.label, step.peaks);
        console.log(`  ${node.name.padEnd(22)} ${step.kind.padEnd(9)} ${step.label.padEnd(24)} → ${result.reason}`);
        if (result.ok && step.kind === "blank") node.calibrated.blank = true;
        if (result.ok && step.kind === "reference") node.calibrated.reference = true;
        save(state);
        await sleep(2000);
      }
    }),
  );
  save(state);
  console.log("Sessions done.");
  process.exit(0);
}

async function label() {
  const state = load();
  let named = 0;
  for (const node of state.nodes) {
    const owner = privateKeyToAccount(state.wallets[node.owner] as `0x${string}`);
    const { json } = await call(`/api/events?node=${node.id}`);
    for (const event of (json.events as { id: string; startedAt: string; endedAt: string; label: unknown }[] | undefined) ?? []) {
      if (event.label) continue;
      const start = Date.parse(event.startedAt);
      const end = Date.parse(event.endedAt);
      // The owner names what actually happened: the episode that overlaps the event most.
      const episode = node.episodes
        .map((item) => ({ item, overlap: Math.min(end, item.end) - Math.max(start, item.start) }))
        .filter((entry) => entry.overlap > 0)
        .sort((a, b) => b.overlap - a.overlap)[0]?.item;
      const name = episode?.label ?? "Other";
      const result = await call(`/api/events/${event.id}/label`, { label: name, signature: await owner.signMessage({ message: `ROInt.network smell label\nEvent: ${event.id}\nLabel: ${name}` }) });
      if (result.status === 200) named += 1;
    }
  }
  console.log(`Owners named ${named} smell events.`);
}

async function status() {
  const state = load();
  const { json } = await call("/api/network/stats");
  console.log(`State: ${state.nodes.length} simulated nodes, ${state.wallets.length} owner wallets (${STATE}).`);
  console.log(`Network: ${String(json.nodes)} nodes (${String(json.simulatedNodes)} simulated), ${String(json.online)} online.`);
  const byPurpose = state.nodes.reduce<Record<string, number>>((acc, node) => ({ ...acc, [node.purpose]: (acc[node.purpose] ?? 0) + 1 }), {});
  console.log(`Purposes: ${JSON.stringify(byPurpose)}; sessions recorded: ${state.nodes.reduce((sum, node) => sum + node.sessions, 0)}.`);
}

async function remove() {
  const { MongoClient } = await import("mongodb");
  const client = await new MongoClient(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017").connect();
  const db = client.db(process.env.MONGODB_NETWORK_DATABASE ?? "roint_network");
  const ids = (await db.collection("nodes").find({ simulated: true }, { projection: { _id: 1 } }).toArray()).map((node) => node._id);
  const wallets = (await db.collection("wallets").find({ simulated: true }, { projection: { _id: 1 } }).toArray()).map((wallet) => wallet._id);
  const byNode = { nodeId: { $in: ids } };
  const counts: Record<string, number> = {};
  for (const name of ["readings", "uploads", "events", "sessions", "activity", "reward_days", "transfers", "verifications"]) {
    counts[name] = (await db.collection(name).deleteMany(byNode)).deletedCount;
  }
  counts.nodes = (await db.collection("nodes").deleteMany({ _id: { $in: ids } })).deletedCount;
  // Simulated wallets only ever earned off-chain (never in a reward root), so they go too.
  counts.wallets = (await db.collection("wallets").deleteMany({ _id: { $in: wallets } })).deletedCount;
  await client.close();
  if (existsSync(STATE)) writeFileSync(STATE, JSON.stringify({ wallets: [], nodes: [] }));
  console.log("Removed simulated data:", counts);
  console.log("Commitments already on-chain stay as history (their proofs for removed uploads are no longer served); on-chain registrations of simulated nodes remain on the testnet registry.");
}

const command = process.argv[2];
const commands: Record<string, () => Promise<void>> = { seed, run, sessions, label, status, remove };
if (!command || !commands[command]) {
  console.log("Usage: npm run sim -- seed | run | sessions | label | status | remove");
  process.exit(1);
}
commands[command]().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
