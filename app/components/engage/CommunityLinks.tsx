"use client";

import { useEffect, useState } from "react";
import { DiscordIcon, GitHubIcon, XIcon } from "@/app/components/icons";
import { format } from "@/app/i18n/config";
import { useMessages } from "@/app/i18n/client";
import en from "@/app/i18n/messages/en.json";
import type { Community } from "@/app/lib/community";

const GITHUB = "https://github.com/roint-network";

// One request per page view, shared by every CommunityLinks on the page.
let pending: Promise<Community> | null = null;
const load = () =>
  (pending ??= fetch("/api/community")
    .then((response) => (response.ok ? (response.json() as Promise<Community>) : Promise.reject(new Error("community"))))
    .catch(() => ({ discordUrl: null, discordOnline: null, xUrl: null })));

/** The resolved Discord/X links, loaded once per page. Null while loading. */
export function useCommunity(): Community | null {
  const [community, setCommunity] = useState<Community | null>(null);
  useEffect(() => {
    let live = true;
    void load().then((value) => live && setCommunity(value));
    return () => {
      live = false;
    };
  }, []);
  return community;
}

/**
 * Discord, X, and GitHub. "pills": labelled buttons in a row (Discord shows who is online);
 * "icons": round icon buttons (footer). Discord and X appear once their links are set in the admin.
 */
export function CommunityLinks({ variant }: { variant: "pills" | "icons" }) {
  const t = useMessages()?.engage.community ?? en.engage.community;
  const community = useCommunity();
  const links: { href: string; icon: React.ReactElement; label: string; badge: string | null }[] = [
    ...(community?.discordUrl ? [{ href: community.discordUrl, icon: <DiscordIcon size={18} />, label: t.discord, badge: community.discordOnline ? format(t.online, { n: community.discordOnline }) : null }] : []),
    ...(community?.xUrl ? [{ href: community.xUrl, icon: <XIcon size={15} />, label: t.x, badge: null }] : []),
    { href: GITHUB, icon: <GitHubIcon size={17} />, label: t.github, badge: null },
  ];

  if (variant === "icons") {
    return (
      <div className="community-icons">
        {links.map((link) => (
          <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label} title={link.label}>{link.icon}</a>
        ))}
      </div>
    );
  }
  return (
    <div className="community-pills">
      {links.map((link) => (
        <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="community-pill">
          {link.icon}
          <span>{link.label}</span>
          {link.badge && <small><i aria-hidden="true" />{link.badge}</small>}
        </a>
      ))}
    </div>
  );
}

/** Discord as a header icon button (next to GitHub) and as a mobile-menu link, once it is set. */
export function DiscordLink({ variant }: { variant: "icon" | "menu" }) {
  const t = useMessages()?.engage.community ?? en.engage.community;
  const community = useCommunity();
  if (!community?.discordUrl) return null;
  return variant === "icon" ? (
    <a href={community.discordUrl} className="icon-button" target="_blank" rel="noopener noreferrer" aria-label={t.discord} title={t.discord}>
      <DiscordIcon size={18} />
    </a>
  ) : (
    <a href={community.discordUrl} target="_blank" rel="noopener noreferrer">{t.discord} ↗</a>
  );
}
