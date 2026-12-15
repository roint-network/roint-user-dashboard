import { useId } from "react";

/*
 * ROInt.network logo, the "linked R": the R's bowl is half a hexagon (a block on Peaq) and its
 * leg is a separate link ending in a node (each sensor). The mark is drawn on a 64-unit grid;
 * the wordmark uses the same R as its first letter, followed by "OInt" (Geist Bold) and
 * ".network" (Geist Medium), outlined. Generated with the brand kit (roint-user-dashboard/public/brand).
 */
const MARK = {
  body: "M18.5 54V12.5H33L43 23.5 33 34.5H18.5",
  link: "M36.5 43 40 48",
  node: { cx: 44, cy: 51.5, r: 7 },
  stroke: 9,
} as const;
const WORDMARK = {
  oint: "M78.60 55.04C92.59 55.04 101.02 45.90 101.02 31.06C101.02 16.23 92.59 6.96 78.60 6.96C64.61 6.96 56.25 16.23 56.25 31.06C56.25 45.90 64.61 55.04 78.60 55.04ZM78.60 46.74C70.95 46.74 66.35 41.04 66.35 31.06C66.35 21.09 70.95 15.26 78.60 15.26C86.31 15.26 90.91 21.09 90.91 31.06C90.91 41.04 86.31 46.74 78.60 46.74ZM105.81 54L115.66 54L115.66 8.00L105.81 8.00ZM122.59 54L132.31 54L132.31 34.89C132.31 29.32 134.58 26.21 138.59 26.21C142.68 26.21 143.91 29.32 143.91 34.89L143.91 54L153.63 54L153.63 31.65C153.63 23.61 149.28 18.50 141.83 18.50C137.23 18.50 133.48 20.31 131.53 24.97L131.34 19.27L122.59 19.27ZM173.32 54L181.74 54L181.74 46.74L176.88 46.74C174.03 46.74 172.61 45.77 172.61 42.40L172.61 26.53L181.74 26.53L181.74 19.27L172.61 19.27L172.61 11.11L162.89 11.11L162.89 19.27L157.32 19.27L157.32 26.53L162.89 26.53L162.89 43.57C162.89 50.83 166.13 54 173.32 54Z",
  network: "M185.18 54L193.60 54L193.60 45.84L185.18 45.84ZM200.01 54L206.88 54L206.88 33.92C206.88 27.83 210.19 24.52 215.05 24.52C219.84 24.52 221.72 27.83 221.72 33.92L221.72 54L228.59 54L228.59 31.84C228.59 24.33 224.63 18.75 216.92 18.75C212.26 18.75 208.31 20.83 206.49 25.49L206.30 19.53L200.01 19.53ZM250.42 54.78C258.06 54.78 263.70 50.50 265.52 44.09L258.39 43.63C257.29 46.87 254.57 48.88 250.48 48.88C245.04 48.88 241.61 45.51 241.28 38.77L266.03 38.77L266.03 37.03C266.03 25.43 259.62 18.75 250.23 18.75C240.44 18.75 234.09 25.88 234.09 36.77C234.09 47.65 240.44 54.78 250.42 54.78ZM258.71 33.59L241.28 33.59C242.06 27.76 245.37 24.59 250.23 24.59C254.95 24.59 258.32 27.50 258.71 33.59ZM283.79 54L290.20 54L290.20 48.36L285.28 48.36C282.43 48.36 281.06 47.39 281.06 44.15L281.06 25.17L290.20 25.17L290.20 19.53L281.06 19.53L281.06 11.43L274.20 11.43L274.20 19.53L268.95 19.53L268.95 25.17L274.20 25.17L274.20 44.67C274.20 51.15 277.24 54 283.79 54ZM303.03 54L310.74 54L317.93 29.38L325.19 54L332.90 54L343.46 19.53L336.20 19.53L328.81 46.48L321.23 19.53L314.69 19.53L307.11 46.48L299.72 19.53L292.53 19.53ZM361.08 54.78C370.93 54.78 377.41 47.72 377.41 36.77C377.41 25.82 370.93 18.75 361.08 18.75C351.17 18.75 344.69 25.82 344.69 36.77C344.69 47.72 351.17 54.78 361.08 54.78ZM361.08 48.82C355.25 48.82 351.81 44.35 351.81 36.77C351.81 29.19 355.25 24.72 361.08 24.72C366.91 24.72 370.28 29.19 370.28 36.77C370.28 44.35 366.91 48.82 361.08 48.82ZM383.43 54L390.30 54L390.30 33.66C390.30 28.21 392.89 25.69 398.14 25.69L401.44 25.69L401.44 19.53L398.14 19.53C393.86 19.53 391.21 21.54 389.91 26.08L389.72 19.53L383.43 19.53ZM406.17 54L413.04 54L413.04 44.80L419.13 38.32L429.82 54L437.72 54L423.73 34.05L437.21 19.53L428.52 19.53L413.04 36.57L413.04 8.00L406.17 8.00Z",
} as const;
const box = (width: number) => `14 6 ${width} 54`;

function Gradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="12" y1="8" x2="52" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#2EF2C1" />
      <stop offset="1" stopColor="#8B7CFF" />
    </linearGradient>
  );
}

function R({ paint }: { paint: string }) {
  return (
    <>
      <path d={MARK.body} stroke={paint} strokeWidth={MARK.stroke} strokeLinejoin="round" />
      <path d={MARK.link} stroke={paint} strokeWidth={MARK.stroke} strokeLinecap="round" />
      <circle cx={MARK.node.cx} cy={MARK.node.cy} r={MARK.node.r} fill={paint} />
    </>
  );
}

/** The R on its own, for icons and tight spaces. */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs><Gradient id={id} /></defs>
      <R paint={`url(#${id})`} />
    </svg>
  );
}

/**
 * "ROInt.network" (or "ROInt" when short) with the linked R as its first letter. Letters use
 * currentColor; ".network" uses the brand__tld class (muted). Size it with CSS height.
 */
export function Wordmark({ short = false, className }: { short?: boolean; className?: string }) {
  const id = useId();
  return (
    <svg viewBox={box(short ? 169.4 : 426.5)} fill="none" role="img" aria-label={short ? "ROInt" : "ROInt.network"} className={className}>
      <defs><Gradient id={id} /></defs>
      <R paint={`url(#${id})`} />
      <path d={WORDMARK.oint} fill="currentColor" />
      {!short && <path d={WORDMARK.network} className="brand__tld" />}
    </svg>
  );
}

export function Logo() {
  return (
    <>
      <Wordmark className="brand__logo brand__logo--full" />
      <Wordmark short className="brand__logo brand__logo--short" />
    </>
  );
}

/** The wordmark for next/og images (no hooks; fixed colors). Height in px. */
export function OgWordmark({ height }: { height: number }) {
  return (
    <svg height={height} width={(height * 426.5) / 54} viewBox={box(426.5)} fill="none">
      {/* next/og renders only plain SVG elements here, so Gradient and R are inlined. */}
      <defs>
        <linearGradient id="og-r" x1="12" y1="8" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2EF2C1" />
          <stop offset="1" stopColor="#8B7CFF" />
        </linearGradient>
      </defs>
      <path d={MARK.body} stroke="url(#og-r)" strokeWidth={MARK.stroke} strokeLinejoin="round" />
      <path d={MARK.link} stroke="url(#og-r)" strokeWidth={MARK.stroke} strokeLinecap="round" />
      <circle cx={MARK.node.cx} cy={MARK.node.cy} r={MARK.node.r} fill="url(#og-r)" />
      <path d={WORDMARK.oint} fill="#F2F5F9" />
      <path d={WORDMARK.network} fill="#8B95A5" />
    </svg>
  );
}

/** The wordmark as plain shapes inside another SVG (blog banners): 426.5 × 54 units from (14, 6). */
export function WordmarkGlyphs({ gradientId }: { gradientId: string }) {
  return (
    <g fill="none">
      <path d={MARK.body} stroke={`url(#${gradientId})`} strokeWidth={MARK.stroke} strokeLinejoin="round" />
      <path d={MARK.link} stroke={`url(#${gradientId})`} strokeWidth={MARK.stroke} strokeLinecap="round" />
      <circle cx={MARK.node.cx} cy={MARK.node.cy} r={MARK.node.r} fill={`url(#${gradientId})`} />
      <path d={WORDMARK.oint} fill="#F2F5F9" />
      <path d={WORDMARK.network} fill="#8B95A5" />
    </g>
  );
}

/** The mark alone (64-unit grid), for illustrations. */
export function MarkGlyph({ gradientId }: { gradientId: string }) {
  return (
    <g fill="none">
      <path d={MARK.body} stroke={`url(#${gradientId})`} strokeWidth={MARK.stroke} strokeLinejoin="round" />
      <path d={MARK.link} stroke={`url(#${gradientId})`} strokeWidth={MARK.stroke} strokeLinecap="round" />
      <circle cx={MARK.node.cx} cy={MARK.node.cy} r={MARK.node.r} fill={`url(#${gradientId})`} />
    </g>
  );
}
