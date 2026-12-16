// The developer documentation at /developers: every article as Markdown (rendered by
// app/lib/markdown.ts), in sidebar order. Consecutive code fences with a title
// (```js JavaScript) become one block with language tabs. The API reference pages are
// generated from the OpenAPI spec instead (see docs-nav.ts).

export type DevSection = "start" | "concepts" | "guides" | "sdks";
export type DevDoc = { slug: string; section: DevSection; title: string; description: string; body: string };

export const DEV_SECTIONS: { id: DevSection; title: string }[] = [
  { id: "start", title: "Getting started" },
  { id: "concepts", title: "Core concepts" },
  { id: "guides", title: "Guides" },
  { id: "sdks", title: "SDKs" },
];

export const devDocHref = (doc: Pick<DevDoc, "slug" | "section">) => (doc.section === "guides" ? `/developers/guides/${doc.slug}` : `/developers/${doc.slug}`);

export const DEV_DOCS: DevDoc[] = [
  // ─── Getting started ───────────────────────────────────────────────────────────────
  {
    slug: "quickstart",
    section: "start",
    title: "Quickstart",
    description: "Make your first request to the ROInt Open API in under a minute. No key, no sign-up.",
    body: `The ROInt Open API serves everything the network produces: ROInt Nodes and their raw sensor readings, signed uploads with Merkle proofs on Peaq, daily open datasets, rewards, and AI modules. It is free, open, and CORS-enabled, so you can call it from a server, a notebook, or a browser.

The base URL is \`https://roint.network/v1\`.

## 1. Call the API

No key is needed. Ask for a summary of the network:

\`\`\`bash curl
curl https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network");
const { data } = await response.json();
console.log(data);
\`\`\`

\`\`\`python Python
import requests

data = requests.get("https://roint.network/v1/network").json()["data"]
print(data)
\`\`\`

Every response is JSON with the result under \`data\`. Lists also have a \`page\` object; errors have an \`error\` object instead. See [Responses and errors](/developers/responses).

## 2. List nodes and read their data

List the nodes online right now, then ask one node for its readings of the last 24 hours:

\`\`\`bash curl
curl "https://roint.network/v1/nodes?online=true&limit=5"
curl "https://roint.network/v1/nodes/302babc01a8f7d64/readings?sensor=MQ-135"
\`\`\`

\`\`\`js JavaScript
const BASE = "https://roint.network/v1";
const { data: nodes } = await (await fetch(\`\${BASE}/nodes?online=true&limit=5\`)).json();
const { data: readings } = await (await fetch(\`\${BASE}/nodes/\${nodes[0].id}/readings?sensor=MQ-135\`)).json();
console.log(nodes[0].name, readings.at(-1));
\`\`\`

\`\`\`python Python
from roint import Client   # pip install roint

roint = Client()
node = next(roint.nodes(online=True))
for reading in roint.readings(node["id"], sensor="MQ-135"):
    print(reading["ts"], reading["raw"])
\`\`\`

Readings are **raw and uncalibrated** values from MQ gas sensors: use them to compare change over time and between places, not as concentrations.

## 3. Get a free key

Without a key you get 30 requests a minute. For 300 a minute, sign in with your wallet at [API keys](/app/api) (one signature, no email) and send the key in the \`X-API-Key\` header:

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

See [API keys](/developers/authentication) and [Rate limits](/developers/rate-limits).

## 4. Verify, don't trust

What makes ROInt different: you don't have to trust our server. Each upload comes with a Merkle proof to a root written on the Peaq blockchain, and each daily dataset has its hash on-chain. [Verify a reading yourself](/developers/guides/verify-reading) shows the whole check in about 20 lines.

## Next steps

- [Core concepts](/developers/nodes-and-readings): how nodes, uploads, proofs, and datasets fit together.
- [API reference](/developers/reference): every endpoint, with live requests from your browser.
- [Python SDK](/developers/sdk-python) and [TypeScript SDK](/developers/sdk-typescript).`,
  },
  {
    slug: "authentication",
    section: "start",
    title: "API keys",
    description: "The API works without a key. A free key, created by signing in with your wallet, raises your limits.",
    body: `Every endpoint is public. A key only identifies you, so you get higher limits than anonymous callers who share an IP.

| Tier | How to get it | Per minute | Per UTC day |
|---|---|---|---|
| Anonymous | Nothing to do | 30 | 1,000 per IP |
| Free | Sign in with your wallet at [API keys](/app/api) | 300 | 50,000 |
| Research | Ask on GitHub with a short description of the project | 1,200 | 500,000 |

## Create a key

1. Open [roint.network/app/api](/app/api).
2. Sign in with your wallet (Sign-In with Ethereum: one signature, no transaction, no email).
3. Create a key and copy it. Keys start with \`roint_\` and are shown once.

You can have several keys, name them, and revoke any of them on the same page.

## Send the key

Use either header:

\`\`\`bash curl
curl -H "X-API-Key: roint_..." https://roint.network/v1/network
# or
curl -H "Authorization: Bearer roint_..." https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network", {
  headers: { "X-API-Key": process.env.ROINT_API_KEY },
});
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key=os.environ["ROINT_API_KEY"])
\`\`\`

Every response tells you which tier was applied in \`X-ROInt-Tier\`.

> **Note:** An unknown or revoked key gets \`401 unauthorized\`; the request is not silently downgraded to anonymous. Remove the header if you meant to call without a key.

## Keep keys private

Keys are tied to your wallet's quota. Keep them on a server or in environment variables, not in front-end code or public repositories. If one leaks, revoke it at [API keys](/app/api) and create another.`,
  },
  {
    slug: "rate-limits",
    section: "start",
    title: "Rate limits",
    description: "Per-minute and daily limits by tier, the headers that report them, and how to back off.",
    body: `Limits are counted per key, or per IP for anonymous calls, in a one-minute window and per UTC day.

| Tier | Per minute | Per UTC day |
|---|---|---|
| Anonymous | 30 | 1,000 |
| Free key | 300 | 50,000 |
| Research key | 1,200 | 500,000 |

## Headers

Every response, including errors, reports where you stand:

| Header | Meaning |
|---|---|
| \`X-RateLimit-Limit\` | Requests allowed in the current minute |
| \`X-RateLimit-Remaining\` | Requests left in the current minute |
| \`X-RateLimit-Reset\` | Seconds until the minute resets |
| \`X-ROInt-Tier\` | \`anonymous\`, \`free\`, or \`research\` |

## When you hit the limit

You get \`429 rate_limited\` with a \`Retry-After\` header in seconds. Wait that long, then retry:

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
\`\`\`

\`\`\`python Python
import time, requests

def get(url, key=None):
    while True:
        response = requests.get(url, headers={"X-API-Key": key} if key else {})
        if response.status_code != 429:
            return response.json()
        time.sleep(int(response.headers["Retry-After"]))
\`\`\`

The Python SDK does this for you.

> **Tip:** For bulk history, download a [daily dataset](/developers/datasets) (one file per day) instead of paging through readings. It costs one request.`,
  },
  {
    slug: "responses",
    section: "start",
    title: "Responses and errors",
    description: "The response envelope, pagination, error codes, and the conventions every endpoint follows.",
    body: `## The envelope

Every response is JSON in one of three shapes:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## Pagination

Lists take \`page\` (from 1) and \`limit\` (default 25, up to 100; readings up to 1,000). The \`page\` object says where you are:

| Field | Meaning |
|---|---|
| \`number\` | This page |
| \`size\` | Items per page |
| \`total\` | Items in the whole list |
| \`pages\` | Number of pages |

Keep requesting \`page + 1\` until \`number\` equals \`pages\`. The SDKs iterate for you.

## Errors

| Status | \`code\` | When |
|---|---|---|
| 400 | \`bad_request\` | A parameter is missing or invalid; \`message\` says which |
| 401 | \`unauthorized\` | The API key is unknown or revoked |
| 404 | \`not_found\` | No such node, upload, day, or module |
| 429 | \`rate_limited\` | Over your limit; see \`Retry-After\` |
| 503 | \`unavailable\` | A dependency (database or chain) is briefly unreachable; retry |

## Conventions

- **Times** are ISO-8601 in UTC (\`2026-10-31T17:37:00.000Z\`). Days are UTC days (\`2026-10-31\`).
- **Node IDs** are 16 hex characters, derived from the node's public key.
- **Hashes** are lowercase hex SHA-256 without \`0x\`; transaction hashes and addresses use \`0x\`.
- **Token amounts** are decimal strings in the 18-decimal base unit, with a readable \`tROINT\` string next to them.
- **Simulated data**: anything produced by the open node simulator is marked \`simulated: true\`. Pass \`origin=real\` to exclude it.
- **CORS** is open, so browser apps can call the API directly.

The API follows semantic versioning; this documentation matches the [OpenAPI 3.1 spec](/v1/openapi.json).`,
  },

  // ─── Core concepts ──────────────────────────────────────────────────────────────────
  {
    slug: "nodes-and-readings",
    section: "concepts",
    title: "Nodes and readings",
    description: "What a ROInt Node is, what it measures, and how its readings are stored and served.",
    body: `## ROInt Nodes

A ROInt Node is a sensor device built by a contributor: an ESP32 with one or two MQ gas sensors (**MQ-135** for general air quality, **MQ-3** for alcohol-type vapours). On first boot it generates a P-256 key pair on the chip. The node ID is derived from the public key, so it can't be forged, and the owner's wallet claims the node by signing a challenge together with it.

\`\`\`bash
curl "https://roint.network/v1/nodes?origin=real&online=true"
curl https://roint.network/v1/nodes/302babc01a8f7d64
\`\`\`

A node object has its \`id\`, \`name\`, \`owner\` wallet, \`sensors\`, \`online\` and \`lastSeenAt\`, its count of \`validUploads\`, and \`place\` (city and country only, detected from its IP when it joined: exact locations and Wi-Fi details are never sent).

## Readings

Every 10 seconds a node uploads one signed reading per sensor. Each reading has its time (\`ts\`), \`sensor\`, the raw ADC value (\`raw\`), the voltage at the pin (\`pinMv\`), a quality \`flag\`, and the hash of the \`upload\` it came in, which leads to its proof. Readings are **raw and uncalibrated**. MQ sensors drift with temperature, humidity, and age, so compare changes and patterns, not absolute levels.

\`\`\`bash
curl "https://roint.network/v1/nodes/302babc01a8f7d64/readings?sensor=MQ-3&from=2026-10-31T00:00:00Z&to=2026-11-01T00:00:00Z&limit=1000"
\`\`\`

- The window is at most **7 days** (default: the last 24 hours). For longer spans, ask window by window or use [datasets](/developers/datasets).
- Up to 1,000 readings per page.
- Readings that fail quality checks are kept with a \`flag\` other than \`ok\`, so nothing is silently dropped.

## Run history

\`/nodes/{id}/uptime?range=24h|7d|30d|all\` returns when the node was online, as runs with start and end times.

## Samples and smell events

Two richer kinds of data sit on top of readings:

- **Smell events** (\`/events\`): moments when a node's signal changed sharply. Owners can label them ("coffee", "cooking"); labelled events train the open [AI modules](/developers/ai-modules).
- **Sample sessions** (\`/sessions\`): guided recordings in which a contributor holds a known sample to the sensor. Each session keeps its recording, the results of its quality gates, and a status such as \`calibrated\`, \`rejected\`, or \`expired\`.`,
  },
  {
    slug: "uploads-and-proofs",
    section: "concepts",
    title: "Uploads and proofs",
    description: "How every reading is signed by its node and sealed into a Merkle root on the Peaq blockchain.",
    body: `ROInt keeps raw data off-chain and proves it on-chain. The chain holds small commitments, and anyone can check that a given reading is covered by one.

## Signed uploads

Each upload is a JSON body signed by the node's on-chip key (\`X-ROInt-Signature\`, ECDSA P-256). The server checks the signature against the node's registered public key before storing anything. The upload's identity is the SHA-256 of its exact bytes, its **hash**.

\`\`\`bash
curl "https://roint.network/v1/uploads?node=302babc01a8f7d64&limit=5"
\`\`\`

## Batches and Merkle roots

About every 10 minutes, all new uploads are sealed into one batch: their hashes are the leaves of a Merkle tree, and the root is written to **Peaq Agung** (chain 9990) as a transaction whose data is:

\`\`\`text
ROINT-ANCHOR:v1:<root>
\`\`\`

These on-chain records are **commitments**. A commitment goes from \`queued\` to \`sent\` to \`confirmed\` once the transaction is in a block.

\`\`\`bash
curl "https://roint.network/v1/commitments?kind=uploads&status=confirmed&limit=3"
curl https://roint.network/v1/commitments/<id>     # re-checked live against the chain
\`\`\`

## Proofs

\`GET /uploads/{hash}\` returns the upload with its \`proof\`: the \`root\`, the \`txHash\`, and the \`path\` of sibling hashes from the leaf to the root. To verify:

1. Start from the upload hash.
2. For each step, hash the pair: \`sha256(node + sibling)\` if \`right\` is true, otherwise \`sha256(sibling + node)\`.
3. The result must equal \`proof.root\`.
4. The transaction \`proof.txHash\` on Peaq must carry \`ROINT-ANCHOR:v1:<root>\`.

A fresh upload has no proof until its batch is sealed (up to about 10 minutes). The full code is in [Verify a reading yourself](/developers/guides/verify-reading).

> **Note:** A proof shows that a reading existed unchanged at a given time and came from a given node. It does not show that the measurement is scientifically correct: that is what review, calibration, and quality flags are for.

## Other commitments

The same mechanism covers daily datasets (\`kind=dataset\`) and AI model fingerprints (\`kind=model\`). See [Datasets](/developers/datasets) and [AI modules](/developers/ai-modules).`,
  },
  {
    slug: "datasets",
    section: "concepts",
    title: "Datasets",
    description: "One open file per UTC day, in CSV and Parquet, with its hash committed on Peaq. CC BY 4.0.",
    body: `After each UTC day ends, all of that day's readings become one dataset. Datasets are the easiest way to work with history: one request per day instead of thousands.

\`\`\`bash
curl https://roint.network/v1/datasets                        # every day, newest first
curl -o day.csv https://roint.network/v1/datasets/2026-10-31   # the CSV
curl -o day.parquet "https://roint.network/v1/datasets/2026-10-31?format=parquet"
curl https://roint.network/v1/datasets/2026-10-31/card       # what's inside
\`\`\`

## Formats

| Format | What it is |
|---|---|
| CSV (default) | The canonical file. Its SHA-256 is the one committed on-chain. |
| Parquet | The same rows, typed, with nulls for missing values, plus \`simulated\`, \`city\`, and \`country_code\`. Its own SHA-256 is in \`X-ROInt-SHA256\`, the CSV's in \`X-ROInt-CSV-SHA256\`. |

## On-chain hash

Each day's CSV hash is written to Peaq as:

\`\`\`text
ROINT-DATASET:v1:<day>:<sha256>
\`\`\`

(\`v2\` adds \`:<ipfs cid>\` when the file is also pinned to IPFS.) Download the file, hash it, and compare: if one byte changed, the hash won't match. See [Check a daily dataset](/developers/guides/verify-dataset).

## Data card

\`/datasets/{day}/card\` describes one day: its columns, row and node counts, how it is proven, how to cite it, and its known limitations. Read it before using a dataset in research.

## Licence

Datasets are published under **CC BY 4.0**: use them for anything, including commercial work, with attribution to ROInt.network contributors.`,
  },
  {
    slug: "rewards",
    section: "concepts",
    title: "Rewards",
    description: "How valid uploads earn tROINT, and how daily reward roots on Peaq make every balance checkable.",
    body: `Contributors earn **tROINT**, a test token on Peaq Agung, for running nodes.

- Every valid upload earns **0.01 tROINT** for the node owner's wallet, up to **50 tROINT per node per day**.
- Flagged uploads earn nothing.
- Simulated nodes never earn claimable rewards.

## Reward roots

Once a day, every wallet's **cumulative** total becomes one leaf of a Merkle tree (OpenZeppelin StandardMerkleTree format), and the root is published to the RewardDistributor contract as a new **epoch**. Owners claim the difference between their cumulative total and what they've already claimed, from the app's Rewards page.

\`\`\`bash
curl https://roint.network/v1/rewards/epochs        # every published root
curl https://roint.network/v1/rewards/epochs/1      # one root with its full list
curl https://roint.network/v1/rewards/0x91b7...     # one wallet: earned, published, claimed
\`\`\`

Because the full list behind each root is public, anyone can rebuild the tree and compare it with the contract. See [Rebuild a reward root](/developers/guides/reward-root).

## Amounts

Amounts are decimal strings in the 18-decimal base unit (like wei), with a readable \`tROINT\` string next to them. Parse them as big integers, never as floating-point numbers.

## Contracts

| Contract | Address on Agung |
|---|---|
| NodeRegistry | \`0x90C38b1B6E66509A0236397E8410A25A738086a1\` |
| ROIntToken (tROINT) | \`0xCe757B064F383A91d6edAaf1c8B62F96A29e9121\` |
| RewardDistributor | \`0x8fFdb08474c084B65f5ecFA38f6a7E96DfC051BE\` |

\`GET /contracts\` returns the same addresses with the chain ID and RPC, so you don't have to hard-code them.`,
  },
  {
    slug: "ai-modules",
    section: "concepts",
    title: "AI modules",
    description: "Open models that run on the network's data: what they do, their model cards, and how to call them.",
    body: `AI modules are open models with a public card and a fingerprint committed on-chain. You can call them through the API, or read their code and run them yourself.

\`\`\`bash
curl https://roint.network/v1/models                   # the registry
curl https://roint.network/v1/models/air-anomaly       # its model card
\`\`\`

## The modules

| Module | What it does | Input |
|---|---|---|
| \`air-anomaly\` | Flags air that is far from a node's own recent normal | A node ID, or your own series of readings |
| \`smell-events\` | Names a smell event from its features, trained on owners' labels | Four features of an event |

## Call a module

\`\`\`bash curl
curl -X POST https://roint.network/v1/models/air-anomaly/predict \\
  -H "Content-Type: application/json" \\
  -d '{ "node": "302babc01a8f7d64", "sensor": "MQ-135" }'
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/models/air-anomaly/predict", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ node: "302babc01a8f7d64", sensor: "MQ-135" }),
});
const { data } = await response.json();
\`\`\`

\`\`\`python Python
from roint import Client

result = Client().predict("air-anomaly", {"node": "302babc01a8f7d64", "sensor": "MQ-135"})
\`\`\`

To judge your own data instead, send \`{ "readings": [{ "ts": "...", "raw": 812 }, ...] }\` (up to 2,000 points). \`smell-events\` takes \`{ "features": [0.6, 0.4, 2.8, 0.1] }\`.

## Unusual air, network-wide

\`GET /anomalies\` runs \`air-anomaly\` across every node and returns the nodes and sensors that are unusual right now, strongest first. Add \`all=true\` to include nodes that are normal.

## Model cards and fingerprints

Each card lists the module's inputs, outputs, training data, benchmark, and limitations. Its fingerprint is committed on Peaq as \`ROINT-MODEL:v1:<id>:<version>:<fingerprint>\`, so you can check that the model answering your requests is the published one.

> **Note:** \`air-anomaly\` is relative to each node's own baseline. It says "unusual for this node", not "unsafe": MQ readings are not concentrations.`,
  },

  // ─── Guides ─────────────────────────────────────────────────────────────────────────
  {
    slug: "verify-reading",
    section: "guides",
    title: "Verify a reading yourself",
    description: "Recompute a reading's Merkle root from its proof and find it on Peaq, with no trust in ROInt's server.",
    body: `Each upload's SHA-256 is a leaf in a Merkle tree whose root is written on Peaq. Recompute the root from the proof, then read the transaction. See [Uploads and proofs](/developers/uploads-and-proofs) for the background.

## The code

Node 18 or later, no dependencies:

\`\`\`js JavaScript
import { createHash } from "node:crypto";

const BASE = "https://roint.network/v1";
const { data: [latest] } = await (await fetch(\`\${BASE}/uploads?limit=1&quality=valid\`)).json();
const { data: upload } = await (await fetch(\`\${BASE}/uploads/\${latest.hash}\`)).json();
if (!upload.proof) throw new Error("Not sealed yet: batches are sealed every ~10 minutes.");

// 1. Walk the proof from the leaf (the upload hash) to the root.
let node = Buffer.from(upload.hash, "hex");
for (const step of upload.proof.path) {
  const sibling = Buffer.from(step.sibling, "hex");
  const pair = step.right ? [node, sibling] : [sibling, node];
  node = createHash("sha256").update(Buffer.concat(pair)).digest();
}
console.log("proof leads to the root:", node.toString("hex") === upload.proof.root);

// 2. The transaction's data is the text ROINT-ANCHOR:v1:<root>.
const rpc = await fetch("https://wss-async-agung.peaq.xyz", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionByHash", params: [upload.proof.txHash] }),
});
const { result: tx } = await rpc.json();
console.log("root is on-chain:", Buffer.from(tx.input.slice(2), "hex").toString() === \`ROINT-ANCHOR:v1:\${upload.proof.root}\`);
\`\`\`

\`\`\`python Python
from roint import Client, verify_upload   # pip install roint

roint = Client()
upload = roint.upload(next(roint.uploads(quality="valid"))["hash"])
verify_upload(upload)   # raises if the proof or the on-chain root doesn't match
\`\`\`

## What this proves

Both checks passing means this exact upload existed, unchanged, when the root was written to Peaq, and it was accepted from a node whose signature the server checked. To also check the signature yourself, fetch the node's public key and use \`verifyNodeSignature\` from the [TypeScript SDK](/developers/sdk-typescript).`,
  },
  {
    slug: "verify-dataset",
    section: "guides",
    title: "Check a daily dataset",
    description: "Download a day's open dataset and check it byte for byte against the hash committed on Peaq.",
    body: `After each UTC day, all of its readings become one CSV. Its SHA-256 is committed on-chain, so the file you download can be checked byte for byte.

\`\`\`bash Shell
curl -s https://roint.network/v1/datasets | jq '.data[0] | {day, sha256, tx: .commitment.txHash}'
curl -s -o day.csv https://roint.network/v1/datasets/2026-10-31
shasum -a 256 day.csv     # must equal sha256 above

# The commitment transaction's data is ROINT-DATASET:v1:<day>:<sha256>
# (v2 adds :<ipfs cid> when the file is pinned).
\`\`\`

\`\`\`python Python
from roint import Client

# Raises if the file's SHA-256 differs from the published (on-chain) hash.
Client().download_dataset("2026-10-31", path="day.csv")
\`\`\`

## Parquet

The Parquet version (\`?format=parquet\`) has the same rows, typed. It isn't the committed file, but the response carries both hashes: \`X-ROInt-SHA256\` (the Parquet file) and \`X-ROInt-CSV-SHA256\` (the committed CSV). See [Datasets](/developers/datasets).`,
  },
  {
    slug: "reward-root",
    section: "guides",
    title: "Rebuild a reward root",
    description: "Rebuild a daily tROINT reward root from its public list and compare it with the contract on Peaq.",
    body: `Once a day every wallet's total earned tROINT becomes one Merkle root on the RewardDistributor. The full list is public: rebuild the tree and compare it with the chain. See [Rewards](/developers/rewards).

\`\`\`ts TypeScript
import { buildRewardTree, createAgungPublicClient, AGUNG_CONTRACTS, REWARD_DISTRIBUTOR_ABI } from "@roint/sdk";

const { data: epoch } = await (await fetch("https://roint.network/v1/rewards/epochs/1")).json();
const tree = buildRewardTree(epoch.entries.map((e) => ({ account: e.account, cumulative: BigInt(e.cumulative) })));
console.log("list builds the published root:", tree.root === epoch.root);

const chain = createAgungPublicClient();
const active = await chain.readContract({ address: AGUNG_CONTRACTS.rewardDistributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "activeEpoch" });
console.log("and it's the root on-chain:", active.root === epoch.root);
\`\`\`

\`\`\`python Python
from roint import Client
from roint.rewards import build_reward_tree   # pip install "roint[rewards]"

epoch = Client().reward_epoch(1)
assert build_reward_tree(epoch["entries"]).root == epoch["root"]
\`\`\``,
  },
  {
    slug: "readings-python",
    section: "guides",
    title: "Analyse readings in Python",
    description: "Load a node's readings into pandas and resample them, with paging and rate limits handled.",
    body: `With the SDK it's one line:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## Without the SDK

Page through the readings (up to 1,000 per page, windows of up to 7 days), waiting politely when rate limited:

\`\`\`python
import time, requests, pandas as pd

BASE = "https://roint.network/v1"
HEADERS = {"X-API-Key": "YOUR_API_KEY"}   # optional
rows, page = [], 1
while True:
    r = requests.get(f"{BASE}/nodes/302babc01a8f7d64/readings",
                     params={"sensor": "MQ-3", "page": page, "limit": 1000}, headers=HEADERS)
    if r.status_code == 429:
        time.sleep(int(r.headers["Retry-After"])); continue
    body = r.json()
    rows += body["data"]
    if page >= body["page"]["pages"]: break
    page += 1

df = pd.DataFrame(rows).assign(ts=lambda d: pd.to_datetime(d["ts"])).set_index("ts")
print(df["raw"].resample("15min").mean().tail())
\`\`\`

## A whole day at once

For full days, a dataset is faster and costs one request:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
  },
  {
    slug: "real-vs-simulated",
    section: "guides",
    title: "Real and simulated data",
    description: "Tell physical boards apart from the open node simulator, and filter either way.",
    body: `Besides physical boards, ROInt has an open node simulator, so tools and models can be developed and tested before the physical network is large. Simulated nodes use the same APIs and the same chain. Everything they produce is marked \`simulated: true\` on nodes, uploads, sessions, and dataset rows, and they never get claimable rewards.

Filter with \`origin\`:

\`\`\`bash Shell
curl "https://roint.network/v1/nodes?origin=real"         # physical boards only
curl "https://roint.network/v1/uploads?origin=simulated"  # only the simulator
curl "https://roint.network/v1/sessions?origin=real&status=calibrated"
\`\`\`

\`\`\`python Python
from roint import Client

for node in Client().nodes(origin="real"):
    print(node["name"])
\`\`\`

> **Tip:** If your results must only come from physical hardware, always pass \`origin=real\`, even when the network currently has no simulated nodes.`,
  },
  {
    slug: "limits",
    section: "guides",
    title: "Handle keys and rate limits",
    description: "Pace your requests with the rate-limit headers and retry correctly on 429.",
    body: `No key: 30 requests a minute and 1,000 a day per IP. A free key (sign in with your wallet at [API keys](/app/api)): 300 a minute, 50,000 a day. Read the headers to pace yourself; on \`429\`, wait \`Retry-After\` seconds.

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
// X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset (s), X-ROInt-Tier on every response.
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key="roint_...")   # retries 429 after Retry-After automatically
list(roint.nodes())
print(roint.rate_limit)               # the last X-RateLimit-* values
\`\`\`

More in [Rate limits](/developers/rate-limits).`,
  },

  // ─── SDKs ──────────────────────────────────────────────────────────────────────────
  {
    slug: "sdk-python",
    section: "sdks",
    title: "Python SDK",
    description: "roint for Python: a client for the whole API, proof and dataset verification, and pandas helpers.",
    body: `\`roint\` has no required dependencies. pandas and reward verification are optional extras.

\`\`\`bash
pip install roint                 # client + proof verification (standard library only)
pip install "roint[pandas]"       # DataFrames and Parquet
pip install "roint[rewards]"      # rebuild tROINT reward roots (keccak-256)
\`\`\`

The package is on PyPI: [pypi.org/project/roint](https://pypi.org/project/roint/). Each version is published from GitHub with trusted publishing, with signed build attestations.

## Quickstart

\`\`\`python
from roint import Client

roint = Client()                          # no key: 30 requests/minute
# roint = Client(api_key="roint_...")     # free key: 300/minute

print(roint.network())
for node in roint.nodes(origin="real"):   # pages are followed for you
    print(node["name"], node["place"]["city"], node["sensors"])

readings = list(roint.readings("302babc01a8f7d64", start="2026-10-31T00:00:00Z", sensor="MQ-3"))
\`\`\`

Lists are iterators that follow pages. A \`429\` is retried after \`Retry-After\`; other errors raise \`roint.RointError\` with \`status\`, \`code\`, and \`message\`. \`client.rate_limit\` holds the last \`X-RateLimit-*\` values.

## Methods

| Area | Methods |
|---|---|
| Network | \`network()\`, \`contracts()\` |
| Nodes | \`nodes(origin, country, sensor, online)\`, \`node(id)\`, \`readings(id, start, end, sensor)\`, \`uptime(id, range)\` |
| Uploads and proofs | \`uploads(node, quality, origin)\`, \`upload(hash)\`, \`commitments(kind, status)\`, \`commitment(id)\` |
| Datasets | \`datasets()\`, \`dataset_card(day)\`, \`download_dataset(day, format, path, verify=True)\` |
| Samples and events | \`sessions(node, label, status, origin)\`, \`session(id)\`, \`events(node, labelled)\` |
| Rewards | \`rewards(address)\`, \`reward_epochs()\`, \`reward_epoch(n)\` |
| AI | \`anomalies(all, origin)\`, \`models()\`, \`model(id)\`, \`predict(id, input)\` |

\`readings()\` accepts any span and fetches it in 7-day windows.

## Verify, don't trust

\`\`\`python
from roint import verify_upload

verify_upload(roint.upload(next(roint.uploads(quality="valid"))["hash"]))
roint.download_dataset("2026-10-31", path="day.csv")   # raises if the SHA-256 differs
\`\`\`

## pandas

\`\`\`python
from roint.frames import dataset_frame, readings_frame

day = dataset_frame(roint, "2026-10-31")
mq3 = readings_frame(roint, "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

Package: [pypi.org/project/roint](https://pypi.org/project/roint/) · Source and issues: [github.com/roint-network/roint-sdk-python](https://github.com/roint-network/roint-sdk-python) · Changelog: [CHANGELOG.md](https://github.com/roint-network/roint-sdk-python/blob/main/CHANGELOG.md).`,
  },
  {
    slug: "sdk-typescript",
    section: "sdks",
    title: "TypeScript SDK",
    description: "@roint/sdk: the network client, node signature verification, and Peaq contract helpers.",
    body: `\`@roint/sdk\` works in browsers, Node 20+, Deno, and Bun.

\`\`\`bash
npm install @roint/sdk
\`\`\`

The package is on npm: [npmjs.com/package/@roint/sdk](https://www.npmjs.com/package/@roint/sdk). Each version is published from GitHub with npm provenance, so you can check which commit built it.

## Network client

\`\`\`ts
import { RointNetworkClient, REWARD_UNITS_PER_TOKEN } from "@roint/sdk";

const roint = new RointNetworkClient("https://roint.network");

const stats = await roint.stats();
console.log(\`\${stats.online}/\${stats.nodes} nodes online in \${stats.countries.length} countries\`);

const node = await roint.node(stats.nodeList[0].id);
const [top] = await roint.leaderboard();
console.log(top.address, top.rewardUnits / REWARD_UNITS_PER_TOKEN, "tROINT");
\`\`\`

Methods: \`stats()\`, \`node(id)\`, \`nodesOwnedBy(wallet)\`, \`events(nodeId?)\`, \`leaderboard()\`, \`wallet(address)\`, \`model()\`, \`search(query)\`, \`uploads({ page, node, quality })\`, \`commitments({ page, kind, status })\`, \`claim(address)\`, \`rewardEpochs()\`, \`rewardEpoch(n)\`. Errors throw \`RointApiError\` with the HTTP status.

## Verify a node's signature

Every node signs its uploads with a P-256 key generated on the chip. Given the node's public key, verify an upload body (exact bytes) and its \`X-ROInt-Signature\`:

\`\`\`ts
import { nodeIdFromPublicKey, verifyNodeSignature } from "@roint/sdk";

const ok = await verifyNodeSignature(publicKeyHex, uploadBody, signatureHex);
const id = await nodeIdFromPublicKey(publicKeyHex); // must equal the node ID
\`\`\`

## Peaq contracts

\`AGUNG_CONTRACTS\` holds the deployed addresses on Agung (chain 9990), with ABIs and viem helpers:

\`\`\`ts
import { AGUNG_CONTRACTS, createAgungPublicClient, readNode, readClaimState } from "@roint/sdk";

const chain = createAgungPublicClient();
const onChain = await readNode(chain, "302babc01a8f7d64");   // public key, owner, revoked
const claim = await readClaimState(chain, "0x...");          // epoch, root, claimed, balance
\`\`\`

To claim tROINT from your own app, use \`claimRewards\` with \`createAgungWalletClient(window.ethereum)\`. Rebuilding a reward root is shown in [Rebuild a reward root](/developers/guides/reward-root).

Package: [npmjs.com/package/@roint/sdk](https://www.npmjs.com/package/@roint/sdk) · Source and issues: [github.com/roint-network/roint-sdk](https://github.com/roint-network/roint-sdk) · Changelog: [CHANGELOG.md](https://github.com/roint-network/roint-sdk/blob/main/CHANGELOG.md).`,
  },
];
