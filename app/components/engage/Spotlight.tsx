"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useLocale, useMessages } from "@/app/i18n/client";
import Link from "@/app/i18n/Link";
import en from "@/app/i18n/messages/en.json";
import type { SpotlightKind, SpotlightLocale } from "@/app/lib/settings";
import { useWallet } from "@/app/providers/Web3Providers";

// The once-per-visitor popup set in the admin console (Growth → Funding & community). Every claim
// in it links to where a visitor can check it; awards and partnerships can't be shown without one.

const SEEN_KEY = "roint-spotlight-seen";
const DELAY_MS = 1400;

const KIND_ICON: Record<SpotlightKind, string> = {
  milestone: "M8 21V4M8 4h10l-2.5 4L18 12H8",
  release: "M8 8h8v8H8zM10 5v3M14 5v3M10 16v3M14 16v3M5 10h3M5 14h3M16 10h3M16 14h3",
  partner: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  award: "M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z",
};

// Leaf pairs along each side of the wreath, from the bottom up: one leaf each side of the stem.
const LEAF = "M0 0C3 -3.6 8 -4.2 13 0C8 4.2 3 3.6 0 0Z";
const LEAVES = Array.from({ length: 11 }, (_, i) => {
  const degrees = 106 + i * 13.5;
  const angle = (degrees * Math.PI) / 180;
  return { x: 100 + 74 * Math.cos(angle), y: 100 + 74 * Math.sin(angle), tangent: degrees + 90, size: 1.05 - i * 0.035 };
}).flatMap((point, i) => [
  { ...point, rotate: point.tangent - 38, key: `${i}a`, i },
  { ...point, rotate: point.tangent + 218, key: `${i}b`, i },
]);

const ROSETTE = Array.from({ length: 24 }, (_, i) => {
  const r = i % 2 ? 10 : 12;
  const a = (i * Math.PI) / 12;
  return `${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

/** A gold rosette with a check, drawn in a 24-unit box: "this links to its proof". */
function SealShape() {
  return (
    <>
      <polygon points={ROSETTE} fill="url(#spotlight-gold)" />
      <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#1b1404" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function ProofSeal({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><SealShape /></svg>;
}

function Wreath({ kind }: { kind: SpotlightKind }) {
  return (
    <svg className="spotlight__wreath" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="spotlight-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2c4" />
          <stop offset=".45" stopColor="#e9bd55" />
          <stop offset="1" stopColor="#a8761c" />
        </linearGradient>
        <radialGradient id="spotlight-medal" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#1d2d5c" />
          <stop offset="1" stopColor="#0a1229" />
        </radialGradient>
      </defs>
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}>
          <path className="spotlight__stem" d="M96 174 A74 74 0 0 1 38.6 58.6" fill="none" stroke="url(#spotlight-gold)" strokeWidth="1.8" strokeLinecap="round" />
          {/* The grow-in animation sits on a wrapper: a CSS transform would replace the leaf's rotation. */}
          {LEAVES.map((leaf) => (
            <g key={leaf.key} className="spotlight__leaf" style={{ "--i": leaf.i } as CSSProperties}>
              <path d={LEAF} transform={`translate(${leaf.x.toFixed(2)} ${leaf.y.toFixed(2)}) rotate(${leaf.rotate.toFixed(1)}) scale(${leaf.size.toFixed(2)})`} fill="url(#spotlight-gold)" />
            </g>
          ))}
        </g>
      ))}
      <circle cx="100" cy="100" r="50" fill="url(#spotlight-medal)" stroke="url(#spotlight-gold)" strokeWidth="3" />
      <circle cx="100" cy="100" r="43" fill="none" stroke="url(#spotlight-gold)" strokeWidth=".8" strokeDasharray="1.5 3" opacity=".7" />
      <g transform="translate(76 76) scale(2)">
        <path d={KIND_ICON[kind]} fill="none" stroke="url(#spotlight-gold)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="translate(128 126) scale(1.45)">
        <g className="spotlight__seal"><SealShape /></g>
      </g>
    </svg>
  );
}

function SpotLink({ href, className, onClick, children }: { href: string; className?: string; onClick?: () => void; children: ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href} className={className} onClick={onClick}>{children}</Link>
  ) : (
    <a href={href} className={className} onClick={onClick} target="_blank" rel="noopener noreferrer">{children}</a>
  );
}

/** Shows the admin's spotlight once per visitor (again when it changes), a moment after load. */
export function Spotlight() {
  const t = useMessages()?.engage.spotlight ?? en.engage.spotlight;
  const spotlight = useWallet().config.spotlight;
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!spotlight) return;
    let seen: string | null = null;
    try {
      seen = window.localStorage.getItem(SEEN_KEY);
    } catch {
      // Storage blocked: show it, it just can't be remembered.
    }
    // "#spotlight" (the admin's "See it on the site" link) shows it even after it was closed.
    if (seen === String(spotlight.version) && window.location.hash !== "#spotlight") return;
    const timer = window.setTimeout(() => {
      // Never on top of another dialog (feedback, wallet) the visitor already opened.
      if (document.querySelector("dialog[open]") || !dialog.current) return;
      dialog.current.showModal();
      // Focus the popup itself, not its close button, so no focus ring shows until the visitor tabs.
      dialog.current.focus();
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [spotlight]);

  if (!spotlight) return null;
  // The visitor's language where the admin wrote one, English field by field otherwise.
  const own = locale === "en" ? undefined : spotlight.translations[locale as SpotlightLocale];
  const title = own?.title || spotlight.title;
  const body = own?.body || spotlight.body;
  const ctaLabel = own?.ctaLabel || spotlight.ctaLabel;

  function dismiss() {
    try {
      window.localStorage.setItem(SEEN_KEY, String(spotlight!.version));
    } catch {
      // Not remembered; fine.
    }
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      className="spotlight"
      tabIndex={-1}
      aria-labelledby="spotlight-title"
      onCancel={dismiss}
      onClick={(event) => { if (event.target === dialog.current) dismiss(); }}
    >
      <div className="spotlight__card">
        <span className="spotlight__sparkle" style={{ "--x": "14%", "--y": "16%", "--d": "0s" } as CSSProperties} aria-hidden="true" />
        <span className="spotlight__sparkle" style={{ "--x": "84%", "--y": "12%", "--d": ".9s" } as CSSProperties} aria-hidden="true" />
        <span className="spotlight__sparkle" style={{ "--x": "90%", "--y": "46%", "--d": "1.7s" } as CSSProperties} aria-hidden="true" />
        <span className="spotlight__sparkle" style={{ "--x": "8%", "--y": "52%", "--d": "2.4s" } as CSSProperties} aria-hidden="true" />
        <button type="button" className="spotlight__close" onClick={dismiss} aria-label={t.close}>×</button>

        <Wreath kind={spotlight.kind} />
        <p className="spotlight__eyebrow">{t.kinds[spotlight.kind]}</p>
        <h2 id="spotlight-title" className="spotlight__title">{title}</h2>
        <p className="spotlight__body">{body}</p>

        {spotlight.proofs.length > 0 && (
          <div className="spotlight__proofs">
            <p><ProofSeal className="spotlight__proofs-seal" />{t.proofs}</p>
            <ul>
              {spotlight.proofs.map((proof, index) => (
                <li key={proof.href}>
                  <SpotLink href={proof.href}>
                    {own?.proofs[index] || proof.label}
                    <span aria-hidden="true">{proof.href.startsWith("/") ? "→" : "↗"}</span>
                  </SpotLink>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="spotlight__actions">
          {ctaLabel && spotlight.ctaHref && (
            <SpotLink href={spotlight.ctaHref} className="spotlight__cta" onClick={dismiss}>{ctaLabel}</SpotLink>
          )}
          <button type="button" className="spotlight__later" onClick={dismiss}>{t.later}</button>
        </div>
      </div>
    </dialog>
  );
}
