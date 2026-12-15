"use client";

import Link from "@/app/i18n/Link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ConnectWalletButton } from "@/app/components/ConnectWalletButton";
import { DiscordLink } from "@/app/components/engage/CommunityLinks";
import { LanguageSwitcher, switchLocale } from "@/app/components/LanguageSwitcher";
import { GitHubIcon } from "@/app/components/icons";
import { Logo } from "@/app/components/Logo";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import { LOCALES, stripLocale } from "@/app/i18n/config";
import { useLocale, useMessages } from "@/app/i18n/client";
import en from "@/app/i18n/messages/en.json";

export const GITHUB_URL = "https://github.com/roint-network";

type NavKey = "explorer" | "leaderboard" | "ai" | "useCases" | "docs" | "blog";
export const navigation: { href: string; key: NavKey; match?: string[] }[] = [
  { href: "/explorer", key: "explorer", match: ["/nodes"] },
  { href: "/leaderboard", key: "leaderboard" },
  { href: "/intelligence", key: "ai" },
  { href: "/use-cases", key: "useCases" },
  { href: "/docs/quickstart", key: "docs", match: ["/docs", "/developers"] },
  { href: "/blog", key: "blog", match: ["/blog"] },
];

/** Header strings in the current language (English in the contributor app). */
const useNav = () => useMessages()?.nav ?? en.nav;

function isActive(pathname: string, item: { href: string; match?: string[] }): boolean {
  if (item.href === "/") return pathname === "/";
  return [item.href, ...(item.match ?? [])].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

function NavLinks() {
  const pathname = stripLocale(usePathname());
  const t = useNav();
  return navigation.map((item) => (
    <Link key={item.href} href={item.href} aria-current={isActive(pathname, item) ? "page" : undefined}>
      {t[item.key]}
    </Link>
  ));
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useNav();
  const testnet = useMessages()?.testnet ?? en.testnet;
  const locale = useLocale();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label={t.homeLabel} onClick={() => setMenuOpen(false)}>
          <Logo />
        </Link>
        <Link href="/testnet" className="beta-tag" title={testnet.badge}>TESTNET</Link>
        <nav className="main-nav" aria-label={t.mainNav}>
          {/* usePathname() needs a Suspense boundary on dynamic routes; the fallback is the same links, unhighlighted. */}
          <Suspense fallback={navigation.map((item) => <Link key={item.href} href={item.href}>{t[item.key]}</Link>)}>
            <NavLinks />
          </Suspense>
        </nav>
        <div className="site-header__actions">
          <LanguageSwitcher />
          <ThemeToggle />
          <a href={GITHUB_URL} className="icon-button" target="_blank" rel="noopener noreferrer" aria-label={t.github}>
            <GitHubIcon />
          </a>
          <DiscordLink variant="icon" />
          <ConnectWalletButton />
          <button
            type="button"
            className="mobile-menu__toggle"
            aria-label={menuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={menuOpen}
            aria-controls="site-mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
        {menuOpen && (
          <nav id="site-mobile-navigation" className="mobile-menu__panel" aria-label={t.mobileNav}>
            {[{ href: "/", label: t.home }, ...navigation.map((item) => ({ href: item.href, label: t[item.key] })), { href: "/app", label: t.openApp }, { href: "/app/add", label: t.addNode }].map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ))}
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            <DiscordLink variant="menu" />
            {/* The header's language button is hidden on small screens; choose here instead. */}
            <div className="mobile-menu__languages" role="group" aria-label={t.language}>
              {LOCALES.map((item) => (
                <button key={item.code} type="button" lang={item.hreflang} aria-pressed={item.code === locale} onClick={() => switchLocale(item.code, window.location.pathname)}>
                  {item.name}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
