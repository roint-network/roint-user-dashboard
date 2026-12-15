import "server-only";

import { getSettings } from "./settings-server.ts";

// The community links for the site, resolved on the server: the invite set in the admin console,
// or the Discord server widget's invite, plus how many members are online (read from the invite,
// or from the widget when there is no invite link).

export type Community = { discordUrl: string | null; discordOnline: number | null; xUrl: string | null };

const CACHE_MS = 5 * 60_000;
let widget: { id: string; at: number; invite: string | null; online: number | null } | null = null;

async function discordWidget(id: string): Promise<{ invite: string | null; online: number | null }> {
  if (widget && widget.id === id && Date.now() - widget.at < CACHE_MS) return widget;
  let value: { invite: string | null; online: number | null } = { invite: null, online: null };
  try {
    const response = await fetch(`https://discord.com/api/guilds/${id}/widget.json`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (response.ok) {
      const body = (await response.json()) as { instant_invite?: unknown; presence_count?: unknown };
      value = {
        invite: typeof body.instant_invite === "string" && /^https:\/\/discord\.(gg|com)\//.test(body.instant_invite) ? body.instant_invite : null,
        online: typeof body.presence_count === "number" ? body.presence_count : null,
      };
    }
  } catch {
    // Widget off or Discord unreachable: the link alone is enough.
  }
  widget = { id, at: Date.now(), ...value };
  return value;
}

let invite: { code: string; at: number; online: number | null } | null = null;

async function inviteOnline(url: string): Promise<number | null> {
  const code = url.split("/").pop() ?? "";
  if (invite && invite.code === code && Date.now() - invite.at < CACHE_MS) return invite.online;
  let online: number | null = null;
  try {
    const response = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (response.ok) {
      const body = (await response.json()) as { approximate_presence_count?: unknown };
      online = typeof body.approximate_presence_count === "number" ? body.approximate_presence_count : null;
    }
  } catch {
    // Discord unreachable: show the link without a count.
  }
  invite = { code, at: Date.now(), online };
  return online;
}

export async function getCommunity(): Promise<Community> {
  const { community } = await getSettings();
  if (community.discordUrl) return { discordUrl: community.discordUrl, discordOnline: await inviteOnline(community.discordUrl), xUrl: community.xUrl };
  const fromWidget = community.discordServerId ? await discordWidget(community.discordServerId) : { invite: null, online: null };
  return { discordUrl: fromWidget.invite, discordOnline: fromWidget.online, xUrl: community.xUrl };
}
