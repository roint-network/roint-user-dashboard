# ROInt.network

The website, contributor app, network server, and Open API of [ROInt.network](https://roint.network)
(Real-time Olfactory Intelligence Network): an open network of low-cost electronic noses. Each
node signs its readings with a key made on its own chip, the network seals them on the Peaq
blockchain, and the data and AI models are open to everyone.

## Requirements

- Node.js 24 and npm
- MongoDB 7 for the network data: a local install, or
  `docker run -d -p 127.0.0.1:27017:27017 mongo:7`

Copy `.env.example` to `.env.local`. The defaults work for local development; every value is
explained in the file.

## Run locally

Install the locked dependencies and start the development server:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). One codebase serves two surfaces,
each with its own root layout (`app/[locale]/(site)` in every language, and `app/(standalone)/(app)`):

**Public site** (roint.network), no wallet needed:

- `/` — what ROInt is, live network summary (KPIs, world map, activity)
- `/explorer` — the live explorer, streamed over Server-Sent Events: overview, uploads,
  on-chain (commitments, open datasets, reward roots, contracts), nodes, samples, smell
  events. Each tab shows the latest rows with a "View all" link; long lists page
- `/explorer/uploads` and `/explorer/commitments` — every upload / commitment, paged from
  the server, with filters and page size in the URL; `/explorer/uploads/[hash]` shows one
  upload with its Merkle inclusion proof, `/explorer/batches/[id]` one commitment checked
  live against the chain, `/explorer/sessions/[id]` one sample session
- `/nodes/[id]` — one ROInt Node: air signal, readings, run history (runs, stops,
  restarts and their reasons), uploads, smell events, on-chain identity
- `/profile/[address]` — any contributor's public profile
- `/leaderboard`, `/ai` (the open smell model), `/docs/quickstart`, `/whitepaper`
- `/about` — mission, principles, and contact (`hello@roint.network`, set once as
  `CONTACT_EMAIL` in `app/lib/site-metadata.ts`; also in the footer, structured data, and
  `/.well-known/security.txt`)

**Contributor app** (app.roint.network; `/app` locally), for node owners with a wallet:

- `/app` — home: node health, alerts, next steps, earnings, AI contribution
- `/app/nodes`, `/app/add` (the join and firmware-update flow; every erase asks first),
  `/app/rewards` (earnings and the on-chain tROINT claim), `/app/samples` (calibration and
  guided sample sessions), `/app/tasks` (name smell events), `/app/activity`,
  `/app/settings`; the leaderboard stays public at `/leaderboard`

**On-chain proofs.** Every few minutes all new upload hashes are sealed into one Merkle
root; after each UTC day ends, its readings are published as a CSV (`/api/network/datasets/DAY`)
whose SHA-256 is also committed. Each commitment is a 0-value transaction whose data is
`ROINT-ANCHOR:v1:<root>` or `ROINT-DATASET:v1:<day>:<sha256>`, sent from the anchor wallet
(`ROINT_ANCHOR_PRIVATE_KEY` in `.env.local`, a dedicated faucet-funded testnet key). Without a
key or funds, commitments are sealed and queued, then sent oldest first. The explorer's
On-chain tab and `/explorer/batches/[id]` check each one live against the chain RPC.

**On-chain identity and rewards (Peaq Agung).** The anchor wallet also relays node
registrations to `NodeRegistry` and, once a day, publishes every wallet's total earned
tROINT as one Merkle root on `RewardDistributor` (`app/lib/reward-publish.ts`). Owners claim
from `/app/rewards`; `/api/rewards/claim?address=` returns the proof against the root read
from the chain, and `/api/rewards/epochs/<n>` (`?format=csv`) publishes each list. Contract
addresses are per chain in the network settings (`registryAddress`, `tokenAddress`,
`distributorAddress`); see `roint-contracts/deployments/9990.json`.

**Verified nodes (optional).** From `/app/verify/[id]` an owner scans the node's QR
sticker (`/sticker/[id]` prints one) with the camera and takes two live photos; the
wallet signs the node ID, both photo hashes, and the time. Operators approve or reject in
the admin console; approved nodes show a blue tick and can be filtered on the explorer.
Photos are stored in the `verifications` collection and served only to signed-in staff.

`proxy.ts` rewrites the app's sections to the root of any `app.*` host, so
`app.roint.network/rewards` serves `/app/rewards`; public pages work on both hosts.
`/join` and `/profile` redirect into the app.

Light and dark themes follow the system by default; the header toggle cycles
System → Light → Dark.

## Network backend

Nodes run `roint-firmware/src/roint_node.cpp` (`esp32-node`, `esp32-s3-node`). On first
boot each node creates a P-256 key that never leaves the chip.

| Route | Purpose |
|---|---|
| `POST /api/nodes/challenge` | One-time challenge (10 min) |
| `POST /api/nodes/register` | Checks node ID ↔ key, the device's signature over the challenge, and the wallet's signature; stores country, city, and rounded coordinates from the IP (GeoJS) |
| `POST /api/ingest` | Signed uploads: signature, one-time body hash (replays rejected even across reboots), 4 s rate limit, quality flags, air signal, smell events + model prediction, rewards, activity, anchoring |
| `GET /api/network/stats` | Everything the explorer shows (aggregates, nodes, activity, events, anchors) |
| `GET /api/nodes/[id]`, `GET /api/nodes?owner=` | One node; nodes owned by a wallet |
| `GET /api/events?node=`, `POST /api/events/[id]/label` | Smell events; owner-signed labels |
| `GET /api/leaderboard`, `GET /api/wallets/[address]` | Rankings; one wallet's rewards |
| `GET /api/ai`, `GET /api/search?q=` | Model report; search by node, wallet, city, or country |
| `GET /api/network/uploads?page=&node=&quality=` | Uploads, paged (or `?before=` / `?minutes=` for live views) |
| `GET /api/network/anchors?page=&kind=&status=` | Commitments, paged, with per-status counts |
| `GET /api/nodes/[id]/uptime?range=24h\|7d\|30d\|all` | Run history: runs, stops, restarts |
| `GET/POST /api/sessions`, `/api/sessions/[id]/{start,data,cancel}` | Sample sessions (owner-signed start and cancel; node-signed start and data) |
| `GET /api/rewards/claim?address=`, `GET /api/rewards/epochs[/n]` | On-chain claim state and proof; published reward lists |
| `GET /api/network?network=agung` | Latest block and recent ROInt contract events (registrations, transfers, reward roots, claims) |

Core logic is in pure, unit-tested modules under `app/lib`: `quality.ts`, `rewards.ts`,
`air.ts`, `knn.ts`, `merkle.ts`, `ingest.ts`, `node-crypto.ts`, `sessions.ts`,
`uptime.ts`, `reward-tree.ts`, `roint-events.ts`.

Runtime network settings (network mode Testnet/Mainnet and chain configs, joining open,
maintenance mode, reward rate and daily cap, warm-up and stuck-sensor rules, minimum firmware,
anchoring on/off and interval, AI label threshold, announcement banner) live in the
`settings` collection (`_id: "network"`) and are re-read every 5 seconds. Missing values fall
back to safe defaults in `app/lib/settings.ts`. Node `status` (suspended / revoked) and wallet
`banned` flags are honored on every upload and registration. `GET /api/config` exposes the
public subset.

Environment (see `.env.example`):

| Variable | Meaning |
|---|---|
| `MONGODB_URI`, `MONGODB_NETWORK_DATABASE` | Database (defaults: local MongoDB, `roint_network`) |
| `ROINT_PUBLIC_SERVER_URL` | URL nodes upload to; in development the LAN address is suggested |
| `ROINT_ANCHOR_PRIVATE_KEY` | Dedicated, faucet-funded **Agung testnet** key that writes Merkle roots on-chain. Without it, roots are sealed and shown as awaiting the chain key |
| `PEAQ_AGUNG_RPC_URL` | Optional RPC override |
| `PINATA_JWT` or `IPFS_API_URL` | Optional: pin each daily open dataset to IPFS and put its CID on-chain |
| `ROINT_REWARD_EPOCH_MS` | Optional: how often a reward root is published (default 24 h) |

## ROInt Open API (`/v1`)

The public, versioned API for developers and researchers. Its contract is the OpenAPI 3.1
spec in `roint-network-core/openapi/roint-v1.yaml`, copied to `app/lib/openapi-v1.json` and
served at `/v1/openapi.json`. Handlers live under `app/v1/` and mostly adapt the internal
`/api/*` handlers (one implementation per query) into one stable envelope: `{ data }`,
`{ data, page }`, `{ error: { code, message } }`, open CORS.

**Keys and limits (v1.1).** `proxy.ts` gates every `/v1` request: an `X-API-Key` (or
`Authorization: Bearer`) selects the key's tier, otherwise the caller's IP gets the anonymous
tier (per minute / per UTC day: anonymous 30 / 1 000, free 300 / 50 000, research 1 200 /
500 000). Responses carry `X-RateLimit-Limit`, `-Remaining`, `-Reset` and `X-ROInt-Tier`; over
the limit → `429` + `Retry-After`; unknown or revoked key → `401`. Owners create keys at
`/app/api` after **Sign-In with Ethereum** (EIP-4361; `/api/auth/{nonce,siwe,session,logout}`,
a 24-hour HttpOnly session). Keys and session tokens are stored only as SHA-256 hashes
(`api_keys`, `auth_sessions`); counters live in `api_usage` (TTL). Logic: `app/lib/api-keys.ts`.

**Docs.** `/docs/*` (project) and `/developers/*` (API) are one docs site: tabs (Start here,
Build a node, Data, API, Guides, Research), each with its own sidebar, ⌘K search, "On this page",
Copy Markdown, and previous/next across all of it (`app/components/docs`, navigation in
`app/lib/docs-nav.ts`). Project pages are in `app/[locale]/(site)/docs/docs-content.ts`; API articles,
concepts, guides, and SDK pages are Markdown in `app/lib/dev-docs.ts` (consecutive titled fences,
```` ```js JavaScript ````, become language tabs). The API reference
(`/developers/reference/<tag>`) is rendered from the spec by `app/lib/openapi-view.ts`:
parameters, fields, curl / JavaScript / Python samples, and a live *Try it*.

```bash
npm run spec:sync   # after editing the spec in roint-network-core
npm test            # includes: every spec path has a handler (and answers CORS preflight)
npm run test:api    # every /v1 response on a running server validates against the spec (ajv)
```

## AI modules (`/v1/models`)

Each module is an entry in `app/lib/models.ts`: a **model card** (task, inputs, outputs, method,
evaluation, limitations, licence), a **predict** function, and a **fingerprint**, the SHA-256 of
its canonical method + parameters (`app/lib/model-registry.ts`). Fingerprints of fixed modules are
committed on Peaq as `ROINT-MODEL:v1:<id>:<version>:<fingerprint>` (a `model` commitment in the
explorer), so anyone can check which exact model produced an answer.

- `air-anomaly` 0.1.0 (`app/lib/anomaly.ts`, pure; live serving in `app/lib/anomaly-server.ts`):
  is a node's air unusual right now compared with its own last 2 hours? Unsupervised, per node
  and sensor, on per-minute means of `ok` readings. `/v1/anomalies` lists the whole network;
  the explorer shows *Unusual air now*.
- `smell-events` 0.1.0: kNN over owner-labelled smell events (no fixed fingerprint; it learns).

```bash
npm run models:benchmark   # replays simulator episodes, rewrites app/lib/model-cards/air-anomaly.json
```

The benchmark is synthetic (planted episodes on simulated noise), so its precision is an upper
bound for physical boards. Adding a module: implement it pure, test it, benchmark it, add a
`ModelModule` to `MODULES`, add its fingerprint to `MODEL_COMMITMENTS` (it is anchored on the next
cycle), and document its inputs in the spec.

## Blog and SEO (`/blog`)

Posts are written in the admin console (*Blog & news*) and stored in the network database
(`posts`); this site only shows posts that are published and whose publish date has passed, so a
future date schedules a post. Bodies are Markdown, rendered by `app/lib/markdown.ts`: everything is
escaped and links/images accept only http(s), relative paths, and mailto, so a post can't inject
HTML. The admin's preview uses an identical copy of that file.

- `/blog` (featured post, categories, topics, paging), `/blog/category/<id>`, `/blog/tag/<tag>`
- `/blog/<slug>`: table of contents, share links, related posts, newer/older, JSON-LD
  `BlogPosting` + `BreadcrumbList`, a generated social image at `/blog/<slug>/og`
- `/blog/rss.xml` (full-text RSS), `/sitemap.xml` (pages, docs, categories, posts), `/robots.txt`
- Site-wide: `metadataBase` from `NEXT_PUBLIC_SITE_URL` (default `https://roint.network`), Open
  Graph defaults and a generated default image, and the latest posts on the home page

## Node simulator (`scripts/simulator`)

Simulated ROInt Nodes for development and for building the API and AI layers before the
physical network is large. They use **only the public APIs**, exactly like boards: each has its
own P-256 device key and its owner's wallet key, joins through `/api/nodes/register`, sends
signed uploads (dated with `measured_at`), records sample sessions in real time, and labels
smell events with wallet signatures. Everything downstream is computed by the real server.

They are **marked, not hidden**: `simulated: true` on the node, its wallet, and every upload;
a *Sim* chip next to the name everywhere; *Real / Simulated* filters on the explorer; the node
count shows "N real · M simulated". Simulated nodes earn tROINT in the **off-chain ledger only**
(so ranks, tiers, and earnings are exercised), are never put in an on-chain reward root, so their
tROINT can't be claimed, and the leaderboard has *All / Real / Simulated* (ranks count within the group).
They may state their city (real nodes always get it from their IP).

```bash
npm run sim -- seed --nodes 60 --hours 23.5   # register, then backfill history (≈ 85k uploads)
npm run sim -- run --interval 30               # keep them uploading live
npm run sim -- sessions --per-node 12          # blank → ethanol → named samples (real time)
npm run sim -- label                           # owners name their smell events
npm run sim -- status
npm run sim -- remove                          # delete every simulated node and its data
```

The simulated world: 15 cities with local rush hours and meal times, per-board clean-air
level and sensitivity, slow drift, rare restarts, and smell episodes (cooking, smoke,
alcohol, cleaning, perfume, fuel, traffic) shaped by what MQ-135 and MQ-3 respond to. Keys
live in `.simulator/` (git-ignored). `SIM_BASE` points it at another server.

Rebuild firmware images into `public/firmware/node` with `npm run build:firmware`
(needs PlatformIO on `PATH`).

## Design system

All colors are tokens defined once in `app/globals.css` (`--ink`, `--body`,
`--muted`, `--line`, `--accent`, `--accent-2`, ...) and exposed to Tailwind as `bg-surface`,
`text-body`, `border-line`, and so on. Don't add hex colors in components; use a
token. Shared building blocks: `.page-head`, `.section-title`, `.card`,
`.button--primary` / `--secondary` / `--brand`, `.stepper`, `.metrics`, `.gradient-text`, and `.badge--live` / `--beta` / `--planned`
for feature status.

## Languages

The public site is in English, Español, Français, Português, Türkçe, 简体中文, 日本語, and 한국어: English at `/`,
other languages under their code (`/fr`, `/ja/ai`). Routes live in `app/[locale]` (root param read
with `next/root-params`), the proxy serves unprefixed paths from `/en`, and messages are typed JSON
in `app/i18n/messages` with English fallback. Menus, footer, the home page, and the AI page are
translated; other pages show English content with a notice and canonical links to English. The
contributor app (`app/(standalone)`) is English. See [TRANSLATING.md](TRANSLATING.md).

## Brand

The mark is the **linked R** (`app/components/Logo.tsx`; files in `public/brand`, shown at
[`/brand`](https://roint.network/brand)): the R's bowl is half a hexagon (a block on Peaq), and its leg
is a separate link ending in a node (each sensor). It is drawn in the brand gradient from
**Scent Mint `#2EF2C1`** to **Neural Violet `#8B7CFF`** on a 64-unit grid with a 9-unit stroke (Geist Bold's stem weight), so the same R is the
first letter of the wordmark (`Wordmark`); the R alone is only for icons. Type is Geist
and Geist Mono. Light and dark themes share one token set; chart colors are validated
per theme. The site is labeled **public beta** while it runs on the Peaq Agung testnet.

## Support the project

ROInt is open source and run by its community: no investors, no token sale, no paywall.

**Donations are coming soon.** We're setting up a transparent way to accept support; until then we
don't take donations online and there is no official donation address. Anyone asking you to send
money or crypto to ROInt isn't us.

To sponsor sensor kits or partner with us on research, write to
**[hello@roint.network](mailto:hello@roint.network)**. You can also help today: run a node, label
smells, contribute code or docs, or star the repositories. See
**[roint.network/support](https://roint.network/support)**.

The page is `app/[locale]/(site)/support` (translated).

## Validate changes

```bash
npm run lint
npm test
npm run build
```

## Contributing

Issues and pull requests are welcome. Read the [contributing guide](https://github.com/roint-network/.github/blob/main/CONTRIBUTING.md)
(branches, versions, CI) and the [code of conduct](https://github.com/roint-network/.github/blob/main/CODE_OF_CONDUCT.md). Report
vulnerabilities privately as described in [SECURITY.md](SECURITY.md), never in a public issue.
Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Licence

Apache-2.0 (see [LICENSE](LICENSE) and [NOTICE](NOTICE)). The ROInt name and logo follow the [brand kit](https://roint.network/brand).
