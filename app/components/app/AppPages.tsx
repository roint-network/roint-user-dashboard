"use client";

import { ApiKeysPage } from "@/app/components/app/ApiKeys";
import { ClaimCard } from "@/app/components/app/ClaimCard";
import Link from "@/app/i18n/Link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { isAddress } from "viem";
import { Icon, useApp } from "@/app/components/app/AppShell";
import { NodeBadge, VerifiedTick } from "@/app/components/node/NodeAvatar";
import { NodeEvents } from "@/app/components/node/NodeEvents";
import { RankCard } from "@/app/components/Leaderboard";
import { SamplesPage as SamplesView } from "@/app/components/samples/SamplesPage";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import {
  AiCard,
  Achievements,
  ActivityList,
  EarningsChart,
  Identicon,
  NodeCard,
  NodeHealth,
  ProfileKpis,
  RewardsTab,
  StepsCard,
  nextSteps,
} from "@/app/components/wallet/ProfileView";
import { useAgungBalance } from "@/app/lib/use-agung-balance";
import { useNow } from "@/app/lib/use-live";
import { useWallet } from "@/app/providers/Web3Providers";
import { goTo } from "@/app/lib/hosts";

export function PageHead({ eyebrow, title, lead, action }: { eyebrow?: string; title: ReactNode; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="app-head">
      <div>
        {eyebrow && <p className="eyebrow m-0">{eyebrow}</p>}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {action}
    </header>
  );
}

function Lookup() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const valid = isAddress(value.trim());
  return (
    <form className="lookup" onSubmit={(event) => { event.preventDefault(); if (valid) goTo(router, `/profile/${value.trim().toLowerCase()}`); }}>
      <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="0x… any contributor's wallet" aria-label="Wallet address" />
      <button type="submit" className="button button--secondary" disabled={!valid}>View profile</button>
    </form>
  );
}

// What a connected owner sees; each uses the same icon as its page in the sidebar.
const FEATURES = [
  { icon: "nodes", title: "Node health", detail: "Uptime, valid data, restarts, and Wi-Fi for every node, with a fix when something's wrong." },
  { icon: "bell", title: "Alerts", detail: "A heads-up when a node goes offline, restart-loops, or needs a firmware update." },
  { icon: "rewards", title: "Earnings", detail: "tROINT per day and per node, against the daily cap, from real uploads." },
  { icon: "tasks", title: "AI tasks", detail: "Name the smell events your nodes detect; every name trains the open model." },
  { icon: "ranks", title: "Rank and streaks", detail: "Your place on the board, the next tier, and days in a row of valid data." },
  { icon: "activity", title: "Your data", detail: "Download your nodes' readings as CSV whenever you like. It's open data." },
] as const;

const NEW_STEPS = [
  { title: "Pick your parts", detail: "An ESP32 and an MQ-135 or MQ-3 gas sensor, a few dollars." },
  { title: "Flash from the browser", detail: "Plug in by USB; the app shows the wiring and installs the firmware." },
  { title: "Claim it with your wallet", detail: "Two free signatures. It shows up on the map right away." },
] as const;

/** Shown in place of a page's content until a wallet is connected: two clear paths, then what you get. */
function ConnectGate() {
  const { connect, isConnecting } = useWallet();
  return (
    <div className="gate">
      <header className="gate__head">
        <p className="eyebrow m-0">ROInt app</p>
        <h1>Your nodes, your rewards, <span className="gradient-text">your data</span></h1>
        <p>One place to run your ROInt nodes, follow what they earn, and help the open model learn to smell.</p>
      </header>

      <div className="gate__paths">
        <section className="gate__path gate__path--primary" aria-labelledby="gate-owner">
          <span className="gate__tag">I run a node</span>
          <h2 id="gate-owner">Connect the wallet that owns it</h2>
          <p>Only your public address is shared: no sign-up, no password, nothing to sign.</p>
          <button type="button" onClick={() => void connect()} disabled={isConnecting} className="button button--brand">{isConnecting ? "Connecting…" : "Connect wallet"}</button>
          <Link href="/blog/set-up-metamask-for-roint" className="gate__help">No wallet yet? Set up MetaMask in five minutes →</Link>
          <ul className="gate__facts">
            <li>Free</li>
            <li>Peaq Agung testnet</li>
            <li>MetaMask or any browser wallet</li>
          </ul>
        </section>

        <section className="gate__path" aria-labelledby="gate-new">
          <span className="gate__tag gate__tag--new">I&apos;m new</span>
          <h2 id="gate-new">Add your first node in about 15 minutes</h2>
          <ol className="gate__steps">
            {NEW_STEPS.map((step, index) => (
              <li key={step.title}><span>{index + 1}</span><div><b>{step.title}</b><small>{step.detail}</small></div></li>
            ))}
          </ol>
          <Link href="/app/add" className="button button--secondary">Add your first node →</Link>
        </section>
      </div>

      <section className="gate__features" aria-labelledby="gate-features">
        <h2 id="gate-features">What you&apos;ll see once connected</h2>
        <ul>
          {FEATURES.map((item) => (
            <li key={item.title}>
              <span className="gate__icon"><Icon name={item.icon} size={20} /></span>
              <div><b>{item.title}</b><p>{item.detail}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="gate__lookup" aria-labelledby="gate-lookup">
        <div>
          <h2 id="gate-lookup">Look up any contributor</h2>
          <p>Every profile is public, like an account page on a block explorer. <Link href="/leaderboard" className="text-link whitespace-nowrap">Leaderboard →</Link></p>
        </div>
        <Lookup />
      </section>
    </div>
  );
}

/** Renders `children` with the loaded profile, or the connect screen / loading / error state. */
function WithProfile({ children }: { children: (profile: NonNullable<ReturnType<typeof useApp>["profile"]>) => ReactNode }) {
  const { address, profile, error } = useApp();
  if (!address) return <ConnectGate />;
  if (error && !profile) return <div className="card"><p className="explorer-panel__error">{error}</p></div>;
  if (!profile) return <div className="app-skeleton" aria-label="Loading"><div /><div /><div /></div>;
  return <>{children(profile)}</>;
}

function greeting(now: number) {
  if (!now) return "Welcome back";
  const hour = new Date(now).getHours();
  return hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export function HomePage() {
  const now = useNow(60_000);
  return (
    <WithProfile>
      {(profile) => {
        const online = profile.nodes.filter((node) => node.online).length;
        const steps = nextSteps(profile, now);
        return (
          <>
            <PageHead
              title={profile.nodes.length === 0 ? "Let's get your first node online" : greeting(now)}
              lead={<span className="inline-flex flex-wrap items-center gap-2"><Identicon address={profile.address} size={20} /> {profile.nodes.length > 0 && <span>{online} of {profile.nodes.length} node{profile.nodes.length === 1 ? "" : "s"} online ·</span>} <span className="tier">{profile.tier.name}</span> {profile.tier.next ? `${Math.round(profile.tier.progress * 100)}% to ${profile.tier.next}` : "Top tier"}</span>}
              action={<Link href="/app/add" className="button button--primary">Add node</Link>}
            />
            <ProfileKpis profile={profile} />
            <div className="explorer__grid">
              <div className="grid min-w-0 gap-4">
                <section className="card">
                  <div className="card-head"><h3 className="m-0">Earnings · 14 days</h3><Link href="/app/rewards" className="text-link text-sm">Rewards →</Link></div>
                  <EarningsChart profile={profile} days={14} />
                </section>
                {profile.nodes.length > 0 && <NodeHealth profile={profile} />}
              </div>
              <div className="profile-side grid min-w-0 gap-4">
                <StepsCard steps={steps} />
                <AiCard profile={profile} isOwner />
              </div>
            </div>
            <Achievements profile={profile} compact />
          </>
        );
      }}
    </WithProfile>
  );
}

type Profile = NonNullable<ReturnType<typeof useApp>["profile"]>;

/** Fleet at a glance: how many nodes, which sensors, where. */
function FleetSummary({ profile }: { profile: Profile }) {
  if (profile.nodes.length === 0) return null;
  const sensors = new Map<string, number>();
  for (const node of profile.nodes) for (const item of node.sensors) sensors.set(item.sensor, (sensors.get(item.sensor) ?? 0) + 1);
  const cities = new Set(profile.nodes.map((node) => node.city).filter(Boolean));
  const countries = new Set(profile.nodes.map((node) => node.country).filter(Boolean));
  const online = profile.nodes.filter((node) => node.online).length;
  return (
    <dl className="fleet">
      <div><dt>Nodes</dt><dd>{profile.nodes.length}</dd></div>
      <div><dt>Online</dt><dd>{online}</dd></div>
      <div><dt>Sensors</dt><dd>{[...sensors].map(([sensor, count]) => `${count}× ${sensor}`).join(" · ")}</dd></div>
      <div><dt>Places</dt><dd>{cities.size ? `${cities.size} cit${cities.size === 1 ? "y" : "ies"}, ${countries.size} countr${countries.size === 1 ? "y" : "ies"}` : "—"}</dd></div>
      <div><dt>Named</dt><dd>{profile.nodes.filter((node) => node.custom).length} of {profile.nodes.length}</dd></div>
      <div><dt>Verified</dt><dd className="inline-flex items-center gap-1"><VerifiedTick size={15} /> {profile.nodes.filter((node) => node.verified).length} of {profile.nodes.length}</dd></div>
    </dl>
  );
}

export function ApiKeysAppPage() {
  return (
    <>
      <PageHead
        title="API keys"
        lead="The Open API is free without a key. A key raises your limits and shows your usage."
      />
      <ApiKeysPage />
    </>
  );
}

export function SamplesAppPage() {
  return (
    <WithProfile>
      {() => (
        <>
          <PageHead
            title="Samples"
            lead="Guided 4-minute recordings of known smells: clean air, the sample, then recovery."
          />
          <SamplesView />
        </>
      )}
    </WithProfile>
  );
}

export function NodesPage() {
  return (
    <WithProfile>
      {(profile) => (
        <>
          <PageHead
            title="My nodes"
            lead={`${profile.nodes.length} node${profile.nodes.length === 1 ? "" : "s"}, ${profile.nodes.filter((node) => node.online).length} online`}
            action={<Link href="/app/add" className="button button--primary">Add node</Link>}
          />
          <FleetSummary profile={profile} />
          <div className="node-grid">
            {profile.nodes.map((node) => <NodeCard key={node.id} node={node} cap={profile.rules.dailyCapPerNode} editable />)}
            <Link href="/app/add" className="node-card2 node-card2--add">
              <span aria-hidden="true">+</span>
              <b>Add a node</b>
              <small>ESP32 + MQ-135 or MQ-3, about 10 minutes</small>
            </Link>
          </div>
        </>
      )}
    </WithProfile>
  );
}

export function RewardsPage() {
  return (
    <WithProfile>
      {(profile) => (
        <>
          <PageHead title="Rewards" lead="tROINT is a test token with no monetary value." action={<Link href="/docs/rewards" className="text-link text-sm">How rewards work →</Link>} />
          <ClaimCard address={profile.address} />
          <RewardsTab profile={profile} inApp />
          <RankCard address={profile.address} />
          <Achievements profile={profile} />
        </>
      )}
    </WithProfile>
  );
}

export function TasksPage() {
  return <WithProfile>{(profile) => <Tasks profile={profile} />}</WithProfile>;
}

/** Nodes with unnamed events first, in full; the rest stay folded until asked for. */
function Tasks({ profile }: { profile: Profile }) {
  const [showAll, setShowAll] = useState(false);
  const pending = new Set(profile.ai.toLabel.map((event) => event.nodeId));
  const withTasks = profile.nodes.filter((node) => pending.has(node.id));
  const others = profile.nodes.filter((node) => !pending.has(node.id));
  const count = profile.ai.toLabel.length;
  const nodeBlock = (node: Profile["nodes"][number]) => (
    <div key={node.id} className="grid gap-2">
      <div className="app-subhead"><NodeBadge id={node.id} name={node.name} avatar={node.avatar} verified={node.verified} size={24} /> <span>· {[node.city, node.country].filter(Boolean).join(", ") || "Unknown location"}</span></div>
      <NodeEvents nodeId={node.id} owner={profile.address} />
    </div>
  );
  return (
    <>
      <PageHead
        title={count ? `${count === 5 ? "5+" : count} smell event${count === 1 ? "" : "s"} to name` : "Nothing to name right now"}
        lead="Your nodes noticed a sharp change in the air. Say what it was; each name trains the open model."
      />
      <div className="explorer__grid">
        <div className="grid min-w-0 gap-4">
          {profile.nodes.length === 0 && <section className="card"><p className="m-0">Add a node first; its smell events show up here.</p></section>}
          {withTasks.map(nodeBlock)}
          {others.length > 0 && !showAll && (
            <div className="app-quiet">
              <span>{withTasks.length ? `No unnamed events on your other ${others.length} node${others.length === 1 ? "" : "s"}.` : `No unnamed events on your ${others.length} node${others.length === 1 ? "" : "s"}. They appear when the air changes sharply.`}</span>
              <button type="button" className="text-link text-sm" onClick={() => setShowAll(true)}>Show {others.length === 1 ? "it" : "all"}</button>
            </div>
          )}
          {showAll && others.map(nodeBlock)}
        </div>
        <div className="grid min-w-0 gap-4 self-start"><AiCard profile={profile} isOwner /></div>
      </div>
    </>
  );
}

export function ActivityPage() {
  return (
    <WithProfile>
      {(profile) => (
        <>
          <PageHead title="Activity" lead="Everything your nodes did, newest first." />
          <div className="explorer__grid">
            <ActivityList profile={profile} />
            <div className="self-start"><Achievements profile={profile} compact /></div>
          </div>
        </>
      )}
    </WithProfile>
  );
}

export function SettingsPage() {
  const { address, chainId, chain, config, disconnect, switchToAgung } = useWallet();
  const { balance, error, loading, refresh } = useAgungBalance(address, chainId, chain.chainId);
  if (!address) return <ConnectGate />;
  const wrongNetwork = chainId !== chain.chainId;
  return (
    <>
      <PageHead title="Settings" />
      <div className="settings-grid">
        <section className="card">
          <h3 className="m-0">Wallet</h3>
          <div className="mt-3 flex items-center gap-3">
            <Identicon address={address} size={44} />
            <p className="mono m-0 break-all text-sm text-ink">{address}</p>
          </div>
          {wrongNetwork ? (
            <>
              <p className="mt-4 text-sm">Your wallet is on another network (chain {chainId ?? "unknown"}).</p>
              <button type="button" onClick={() => void switchToAgung()} className="button button--primary button--small mt-2">Switch to {chain.name}</button>
            </>
          ) : (
            <>
              <p className="mono mt-4 text-2xl text-ink">{balance ?? (loading ? "…" : "—")} <span className="text-base text-muted">{chain.currency}</span></p>
              <p className="text-xs text-muted">Gas balance for transactions. Not a ROInt reward.</p>
              {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
            </>
          )}
          <div className="button-row mt-4">
            {!wrongNetwork && <button type="button" onClick={() => void refresh()} disabled={loading} className="button button--secondary button--small">Refresh</button>}
            {chain.faucetUrl && <a href={chain.faucetUrl} target="_blank" rel="noopener noreferrer" className="button button--secondary button--small">Get test gas ↗</a>}
            <Link href={`/profile/${address.toLowerCase()}`} className="button button--secondary button--small">Public profile</Link>
            <button type="button" onClick={disconnect} className="button button--secondary button--small">Disconnect</button>
          </div>
        </section>
        <section className="card">
          <h3 className="m-0">Network</h3>
          <dl className="kv">
            <div><dt>Mode</dt><dd>{config.network === "mainnet" ? "Mainnet" : "Testnet"}</dd></div>
            <div><dt>Chain</dt><dd>{chain.name} · {chain.chainId}</dd></div>
            <div><dt>Explorer</dt><dd><a href={chain.explorerUrl} target="_blank" rel="noopener noreferrer" className="text-link">{chain.explorerUrl.replace(/^https?:\/\//, "")} ↗</a></dd></div>
            <div><dt>Joining</dt><dd>{config.joinOpen ? "Open" : "Paused by operators"}</dd></div>
          </dl>
        </section>
        <section className="card">
          <h3 className="m-0">Your data</h3>
          <p className="mt-2 text-sm">Every reading your nodes upload is open data. Download it as CSV: time, node, sensor, raw value, pin voltage, quality, and upload hash.</p>
          <div className="button-row mt-4">
            <a href={`/api/wallets/${address}/export?days=7`} className="button button--secondary button--small">Last 7 days</a>
            <a href={`/api/wallets/${address}/export?days=30`} className="button button--secondary button--small">Last 30 days</a>
          </div>
        </section>
        <section className="card">
          <h3 className="m-0">Display</h3>
          <div className="mt-3 flex items-center gap-3"><ThemeToggle /><span className="text-sm">Theme: follows your system until you pick one.</span></div>
          <h3 className="mt-6 mb-0">Privacy</h3>
          <p className="mt-2 text-sm">
            ROInt has no accounts or passwords. The app is built from public data: the nodes your wallet owns and what they
            upload. Node locations are shown at city level only, rounded to about 11 km.
          </p>
        </section>
      </div>
    </>
  );
}
