import Link from "@/app/i18n/Link";
import { useId } from "react";
import { defaultNodeAvatar, NODE_AVATARS } from "@/app/lib/node-identity";

/** A node's avatar: its glyph on its gradient tile. Falls back to the automatic avatar for unknown ids. */
export function NodeAvatar({ avatar, nodeId = "", size = 32, online }: { avatar: string; nodeId?: string; size?: number; online?: boolean }) {
  const gradient = useId();
  const item = NODE_AVATARS.find((entry) => entry.id === avatar) ?? NODE_AVATARS.find((entry) => entry.id === defaultNodeAvatar(nodeId))!;
  return (
    <span className="node-avatar" style={{ width: size, height: size }} data-online={online === undefined ? undefined : online}>
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={item.from} />
            <stop offset="1" stopColor={item.to} />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill={`url(#${gradient})`} />
        <g transform="translate(5 5) scale(.9167)">
          <path d={item.path} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </span>
  );
}

/** The blue verified tick: an operator reviewed this node's camera verification. */
export function VerifiedTick({ size = 16, title = "Verified node: hardware checked by camera and reviewed" }: { size?: number; title?: string }) {
  return (
    <svg className="verified-tick" width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Verified">
      <title>{title}</title>
      <path fill="var(--verified)" d="M12 1.5l2.6 1.9 3.2-.2 1 3.1 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3.1-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3.1-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3.1 3.2.2z" />
      <path d="m7.8 12.3 2.8 2.8 5.6-5.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Avatar + name (+ short ID), linking to the node page unless `href` is false. */
/** Marks data from the open node simulator. */
export function SimulatedChip() {
  return <span className="sim-chip" title="Simulated node: run by the open node simulator, not a physical board. Its tROINT is off-chain only and can never be claimed.">Sim</span>;
}

export function NodeBadge({
  id,
  name,
  avatar,
  online,
  verified = false,
  size = 28,
  showId = true,
  href,
  simulated = false,
}: {
  id: string;
  name: string;
  avatar: string;
  online?: boolean;
  verified?: boolean;
  size?: number;
  showId?: boolean;
  href?: string | false;
  /** Run by the open node simulator; marked so it's never mistaken for a physical board. */
  simulated?: boolean;
}) {
  const body = (
    <>
      <NodeAvatar avatar={avatar} nodeId={id} size={size} online={online} />
      <span className="node-badge__text">
        <b>{name}{verified && <VerifiedTick size={Math.max(14, Math.round(size * 0.55))} />}{simulated && <SimulatedChip />}</b>
        {showId && <code>{id.slice(0, 8)}</code>}
      </span>
    </>
  );
  return href === false ? (
    <span className="node-badge">{body}</span>
  ) : (
    <Link href={href ?? `/nodes/${id}`} className="node-badge" title={`${name} · node ${id}`}>
      {body}
    </Link>
  );
}
