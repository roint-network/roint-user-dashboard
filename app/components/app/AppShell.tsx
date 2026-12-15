"use client";

import Link from "@/app/i18n/Link";
import { usePathname } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Profile } from "@/app/api/wallets/[address]/profile/route";
import { ConsentSettingsLink } from "@/app/components/AnalyticsConsent";
import { OpenFeedbackButton } from "@/app/components/engage/OpenFeedbackButton";
import { Announcement } from "@/app/components/Announcement";
import { LogoMark, Wordmark } from "@/app/components/Logo";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import { Identicon, nextSteps, useProfile, type Step } from "@/app/components/wallet/ProfileView";
import { shortAddress } from "@/app/lib/format";
import { isAppPath } from "@/app/lib/hosts";
import type { LiveStatus } from "@/app/lib/use-live";
import { useNow } from "@/app/lib/use-live";
import { useWallet } from "@/app/providers/Web3Providers";

type AppState = {
  address: string | null;
  profile: Profile | null;
  error: string | null;
  status: LiveStatus;
  /** Things that need the owner's attention (warnings and to-dos), most important first. */
  alerts: Step[];
};

const AppContext = createContext<AppState>({ address: null, profile: null, error: null, status: "connecting", alerts: [] });

export function useApp(): AppState {
  return useContext(AppContext);
}

/** Loads the connected wallet's profile once for every app page, kept live by the network stream. */
function ConnectedData({ address, children }: { address: string; children: ReactNode }) {
  const { profile, error, status } = useProfile(address);
  const now = useNow(15_000);
  const alerts = profile ? nextSteps(profile, now).filter((step) => step.tone !== "ok") : [];
  return <AppContext.Provider value={{ address, profile, error, status, alerts }}>{children}</AppContext.Provider>;
}

function AppData({ children }: { children: ReactNode }) {
  const { address } = useWallet();
  if (!address) return <AppContext.Provider value={{ address: null, profile: null, error: null, status: "connecting", alerts: [] }}>{children}</AppContext.Provider>;
  // Keyed by address so switching wallets starts from a clean state.
  return <ConnectedData key={address} address={address}>{children}</ConnectedData>;
}

const icon = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  nodes: "M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 9h6v6H9z",
  add: "M12 5v14M5 12h14",
  rewards: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 1.9-3 .9-3 1.9 1.3 1.8 3 1.8 3-.8 3-1.8M12 6v1.7M12 16.3V18",
  tasks: "M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  ranks: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",
  samples: "M9 3h6M10 3v6L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 14h9",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  explorer: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  docs: "M6 3h9l5 5v13H6zM14 3v6h6M9 13h7M9 17h7",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  api: "M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12",
} as const;

export function Icon({ name, size = 18 }: { name: keyof typeof icon; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icon[name]} />
    </svg>
  );
}

type NavItem = { href: string; label: string; icon: keyof typeof icon; badge?: (state: AppState) => number | null };

const NAV: NavItem[] = [
  { href: "/app", label: "Home", icon: "home" },
  { href: "/app/nodes", label: "My nodes", icon: "nodes", badge: (s) => s.profile?.nodes.length || null },
  { href: "/app/add", label: "Add node", icon: "add" },
  { href: "/app/rewards", label: "Rewards", icon: "rewards" },
  { href: "/app/samples", label: "Samples", icon: "samples" },
  { href: "/app/tasks", label: "AI tasks", icon: "tasks", badge: (s) => s.profile?.ai.toLabel.length || null },
  { href: "/app/activity", label: "Activity", icon: "activity" },
  { href: "/app/api", label: "API keys", icon: "api" },
  { href: "/app/settings", label: "Settings", icon: "settings" },
];

/** Bottom bar on phones: the four most used places plus "More". */
const TABBAR = ["/app", "/app/nodes", "/app/add", "/app/rewards"];

function isActive(browserPath: string, href: string) {
  // On the app host the browser shows "/nodes" for the "/app/nodes" route.
  const pathname = isAppPath(browserPath) ? browserPath : `/app${browserPath === "/" ? "" : browserPath}`;
  return href === "/app" ? pathname === "/app" || pathname === "/app/" : pathname === href || pathname.startsWith(`${href}/`);
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const state = useApp();
  return (
    <>
      {NAV.map((item) => {
        const badge = item.badge?.(state);
        return (
          <Link key={item.href} href={item.href} className="app-nav__link" aria-current={isActive(pathname, item.href) ? "page" : undefined} onClick={onNavigate}>
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {badge ? <em>{badge}</em> : null}
          </Link>
        );
      })}
    </>
  );
}

function TabBar({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
  const pathname = usePathname();
  return (
    <>
      {NAV.filter((item) => TABBAR.includes(item.href)).map((item) => (
        <Link key={item.href} href={item.href} aria-current={isActive(pathname, item.href) ? "page" : undefined}>
          <Icon name={item.icon} size={20} />
          <span>{item.label === "My nodes" ? "Nodes" : item.label === "Add node" ? "Add" : item.label}</span>
        </Link>
      ))}
      <button type="button" onClick={onMore} aria-expanded={moreOpen}>
        <Icon name="more" size={20} />
        <span>More</span>
      </button>
    </>
  );
}

/** Closes a popover on outside click or Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

function Notifications() {
  const { alerts, address } = useApp();
  const { open, setOpen, ref } = usePopover();
  if (!address) return null;
  return (
    <div className="popover" ref={ref}>
      <button type="button" className="icon-button app-bell" aria-label={`Notifications${alerts.length ? `, ${alerts.length} new` : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" />
        {alerts.length > 0 && <em>{alerts.length}</em>}
      </button>
      {open && (
        <div className="popover__panel popover__panel--wide" role="dialog" aria-label="Notifications">
          <p className="popover__title">Notifications</p>
          {alerts.length === 0 ? (
            <p className="popover__empty">All clear. Your nodes are online and nothing needs you.</p>
          ) : (
            <ul className="todo todo--compact">
              {alerts.map((step, index) => (
                <li key={index} data-tone={step.tone}>
                  <i aria-hidden="true">{step.tone === "warn" ? "!" : "→"}</i>
                  <div>
                    <b>{step.title}</b>
                    <p>{step.detail}</p>
                  </div>
                  {step.href && step.cta && <Link href={step.href} className="button button--secondary button--small" onClick={() => setOpen(false)}>{step.cta}</Link>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function WalletMenu() {
  const { address, chainId, chain, connect, disconnect, switchToAgung, isConnecting, error } = useWallet();
  const { profile } = useApp();
  const { open, setOpen, ref } = usePopover();
  const [copied, setCopied] = useState(false);
  if (!address || chainId !== chain.chainId) {
    return (
      <div className="wallet-control">
        {!address ? (
          <button type="button" className="header-action header-action--primary" onClick={() => void connect()} disabled={isConnecting}>
            {isConnecting ? "Connecting…" : "Connect wallet"}
          </button>
        ) : (
          <button type="button" className="header-action header-action--warn" onClick={() => void switchToAgung()}>Switch to {chain.name}</button>
        )}
        {error && <span role="alert" className="wallet-control__error">{error}</span>}
      </div>
    );
  }
  return (
    <div className="popover" ref={ref}>
      <button type="button" className="app-wallet" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Identicon address={address} size={26} />
        <span className="mono">{shortAddress(address)}</span>
      </button>
      {open && (
        <div className="popover__panel" role="menu">
          <div className="app-wallet__head">
            <Identicon address={address} size={40} />
            <div className="min-w-0">
              <p className="mono m-0 truncate text-ink" title={address}>{shortAddress(address)}</p>
              <p className="m-0 text-xs text-muted">{profile ? `${profile.tier.name}${profile.rank ? ` · rank #${profile.rank}` : ""}` : chain.name}</p>
            </div>
          </div>
          <button type="button" role="menuitem" onClick={() => void navigator.clipboard?.writeText(address).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); })}>
            {copied ? "Copied ✓" : "Copy address"}
          </button>
          <Link role="menuitem" href={`/profile/${address.toLowerCase()}`} onClick={() => setOpen(false)}>Public profile</Link>
          <a role="menuitem" href={`${chain.explorerUrl}/account/${address}`} target="_blank" rel="noopener noreferrer">View on Subscan ↗</a>
          <Link role="menuitem" href="/app/settings" onClick={() => setOpen(false)}>Settings</Link>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); disconnect(); }}>Disconnect</button>
        </div>
      )}
    </div>
  );
}

function NetworkChip() {
  const { chain, config } = useWallet();
  const { status, address } = useApp();
  return (
    <span className="app-chip" title={`${chain.name} · chain ${chain.chainId}`}>
      <i data-state={address ? status : "live"} />
      {config.network === "mainnet" ? "Mainnet" : "Testnet"}
    </span>
  );
}

const navFallback = NAV.map((item) => (
  <Link key={item.href} href={item.href} className="app-nav__link"><Icon name={item.icon} /><span>{item.label}</span></Link>
));

/** The contributor app: sidebar on desktop, bottom tab bar on phones, one shared data source. */
export function AppShell({ children }: { children: ReactNode }) {
  const [more, setMore] = useState(false);
  return (
    <AppData>
      <div className="app">
        <aside className="app-side" aria-label="App navigation">
          <Link href="/app" className="app-brand">
            <Wordmark short className="app-brand__logo" />
            <b>app</b>
          </Link>
          <Link href="/testnet" className="beta-tag app-brand__net" title="ROInt runs on the Peaq Agung testnet">TESTNET</Link>
          <nav className="app-nav">
            <Suspense fallback={navFallback}><SideNav /></Suspense>
          </nav>
          <div className="app-nav app-nav--secondary">
            <p>Network</p>
            <Link href="/explorer" className="app-nav__link"><Icon name="explorer" /><span>Explorer</span></Link>
            <Link href="/leaderboard" className="app-nav__link"><Icon name="ranks" /><span>Leaderboard</span></Link>
            <Link href="/docs/quickstart" className="app-nav__link"><Icon name="docs" /><span>Docs</span></Link>
            <Link href="/" className="app-nav__link"><LogoMark size={18} /><span>roint.network</span></Link>
          </div>
          <p className="app-legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link><OpenFeedbackButton className="consent-link">Feedback</OpenFeedbackButton><ConsentSettingsLink /></p>
        </aside>

        <div className="app-main">
          <header className="app-top">
            <Link href="/app" className="app-top__brand" aria-label="ROInt app home"><LogoMark size={26} /></Link>
            <div className="app-top__actions">
              <NetworkChip />
              <Notifications />
              <ThemeToggle />
              <WalletMenu />
            </div>
          </header>
          <Announcement />
          <main className="app-content">{children}</main>
        </div>

        <nav className="app-tabbar" aria-label="App sections">
          <Suspense fallback={null}><TabBar onMore={() => setMore((open) => !open)} moreOpen={more} /></Suspense>
        </nav>
        {more && (
          <div className="app-sheet" role="dialog" aria-label="More">
            <button type="button" className="app-sheet__scrim" aria-label="Close" onClick={() => setMore(false)} />
            <nav className="app-sheet__panel">
              <Suspense fallback={navFallback}><SideNav onNavigate={() => setMore(false)} /></Suspense>
              <Link href="/explorer" className="app-nav__link" onClick={() => setMore(false)}><Icon name="explorer" /><span>Explorer</span></Link>
              <Link href="/leaderboard" className="app-nav__link" onClick={() => setMore(false)}><Icon name="ranks" /><span>Leaderboard</span></Link>
              <Link href="/docs/quickstart" className="app-nav__link" onClick={() => setMore(false)}><Icon name="docs" /><span>Docs</span></Link>
            </nav>
          </div>
        )}
      </div>
    </AppData>
  );
}
