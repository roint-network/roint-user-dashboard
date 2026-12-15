import type { ReactNode } from "react";
import { MarkGlyph, WordmarkGlyphs } from "@/app/components/Logo";
import { bannerMotif, wrapTitle, type Motif } from "@/app/lib/banner";

// The blog's banner: one design for every post, 1200 × 630 (the social-image size), so cards,
// the featured post, and the post page line up. The ROInt canvas and glow, the wordmark, the
// section and title, and one illustration that says what the post is about (app/lib/banner.ts).

const PANEL = { fill: "#0D131B", stroke: "#273244", strokeWidth: 2 } as const;

/** Illustrations, drawn around (0, 0) within about ±260 × ±125. */
function Illustration({ motif, g }: { motif: Motif; g: string }) {
  const line = `url(#${g}-line)`;
  const fill = `url(#${g}-fill)`;
  const hex = (x: number, y: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => `${x + r * Math.cos((Math.PI / 3) * i + Math.PI / 6)},${y + r * Math.sin((Math.PI / 3) * i + Math.PI / 6)}`).join(" ");
  const art: Record<Motif, ReactNode> = {
    wallet: (
      <>
        <path d="M-250 40 C-210 40 -200 0 -160 0" stroke={line} strokeWidth="3" strokeDasharray="6 8" fill="none" />
        <polygon points={hex(-262, 40, 26)} {...PANEL} stroke={line} />
        <rect x="-160" y="-95" width="320" height="200" rx="26" {...PANEL} />
        <rect x="-160" y="-95" width="320" height="54" rx="26" fill={fill} opacity=".22" />
        <rect x="40" y="-20" width="150" height="70" rx="18" fill="#111A24" stroke={line} strokeWidth="3" />
        <circle cx="80" cy="15" r="12" fill={fill} />
        <rect x="-130" y="-10" width="120" height="12" rx="6" fill="#273244" />
        <rect x="-130" y="16" width="80" height="12" rx="6" fill="#273244" />
        <rect x="-130" y="58" width="150" height="16" rx="8" fill={fill} opacity=".55" />
        <circle cx="160" cy="-95" r="40" fill={fill} />
        <path d="M142 -95 l12 13 l24 -27" stroke="#07090D" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    chain: (
      <>
        <path d="M-120 18 L-50 -12 M50 -12 L120 18" stroke={line} strokeWidth="4" />
        {[[-175, 30], [0, -30], [175, 30]].map(([x, y], i) => (
          <g key={i}>
            <polygon points={hex(x!, y!, 66)} {...PANEL} stroke={i === 1 ? line : "#273244"} strokeWidth={i === 1 ? 4 : 2} />
            <polygon points={hex(x!, y!, 30)} fill={fill} opacity={i === 1 ? 0.9 : 0.35} />
          </g>
        ))}
        <rect x="-118" y="82" width="236" height="44" rx="22" fill="#111A24" stroke={line} strokeWidth="2" />
        <text x="0" y="111" textAnchor="middle" className="post-banner__mono" fontSize="20" fill="#5CF4D2">PEAQ AGUNG · 9990</text>
      </>
    ),
    node: (
      <>
        {[56, 38, 20].map((r, i) => <path key={r} d={`M${-125 - r} -84 A ${r} ${r} 0 0 1 ${-125 + r} -84`} stroke={line} strokeWidth="4" fill="none" strokeLinecap="round" opacity={0.35 + i * 0.25} />)}
        <rect x="-250" y="-60" width="250" height="140" rx="14" {...PANEL} />
        {Array.from({ length: 10 }, (_, i) => <rect key={`t${i}`} x={-236 + i * 23} y="-72" width="8" height="14" rx="2" fill="#273244" />)}
        {Array.from({ length: 10 }, (_, i) => <rect key={`b${i}`} x={-236 + i * 23} y="78" width="8" height="14" rx="2" fill="#273244" />)}
        <rect x="-205" y="-30" width="96" height="80" rx="8" fill="#111A24" stroke={line} strokeWidth="3" />
        <text x="-157" y="17" textAnchor="middle" className="post-banner__mono" fontSize="18" fill="#C9D2DE">ESP32</text>
        <path d="M0 0 C40 0 50 10 90 10" stroke={line} strokeWidth="4" fill="none" />
        <circle cx="160" cy="10" r="72" {...PANEL} stroke={line} strokeWidth="4" />
        <circle cx="160" cy="10" r="48" fill="#111A24" stroke="#273244" strokeWidth="2" />
        {Array.from({ length: 5 }, (_, i) => <line key={i} x1={124 + i * 18} y1="-26" x2={124 + i * 18} y2="46" stroke={line} strokeWidth="2" opacity=".6" />)}
        <path d="M120 -70 C130 -100 150 -105 160 -125 M160 -70 C170 -95 185 -100 192 -122" stroke={line} strokeWidth="3" fill="none" opacity=".7" strokeLinecap="round" />
      </>
    ),
    product: (
      <>
        <rect x="-270" y="-120" width="540" height="250" rx="18" {...PANEL} />
        <circle cx="-246" cy="-98" r="6" fill="#FF6B6B" opacity=".7" />
        <circle cx="-226" cy="-98" r="6" fill="#F2C94C" opacity=".7" />
        <circle cx="-206" cy="-98" r="6" fill="#2EF2C1" opacity=".7" />
        <rect x="-255" y="-75" width="100" height="190" rx="10" fill="#111A24" />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="-240" y={-60 + i * 32} width={i === 1 ? 70 : 60} height="12" rx="6" fill={i === 1 ? fill : "#273244"} opacity={i === 1 ? 0.9 : 1} />)}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={-140 + i * 135} y="-75" width="122" height="62" rx="10" fill="#111A24" stroke="#273244" />
            <rect x={-126 + i * 135} y="-62" width="50" height="8" rx="4" fill="#3A475B" />
            <rect x={-126 + i * 135} y="-42" width={36 + i * 14} height="16" rx="5" fill={i === 0 ? fill : "#C9D2DE"} opacity={i === 0 ? 1 : 0.8} />
          </g>
        ))}
        <rect x="-140" y="0" width="392" height="115" rx="10" fill="#111A24" stroke="#273244" />
        <path d="M-125 95 L-80 70 L-40 82 L5 40 L50 58 L95 20 L140 35 L185 10 L235 24" stroke={line} strokeWidth="4" fill="none" strokeLinejoin="round" />
        <path d="M-125 95 L-80 70 L-40 82 L5 40 L50 58 L95 20 L140 35 L185 10 L235 24 L235 108 L-125 108 Z" fill={fill} opacity=".12" />
      </>
    ),
    signal: (
      <>
        <path d="M-260 100 H260 M-260 100 V-110" stroke="#273244" strokeWidth="2" />
        {[-60, 0, 60].map((y) => <path key={y} d={`M-260 ${y} H260`} stroke="#1A2330" strokeWidth="1.5" />)}
        <path d="M-250 70 C-200 72 -170 64 -130 66 C-90 68 -70 60 -40 58 C-10 56 0 -90 40 -96 C80 -100 90 40 120 50 C160 60 200 56 250 58" stroke={line} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M40 -96 V100" stroke={line} strokeWidth="2" strokeDasharray="5 7" />
        <circle cx="40" cy="-96" r="11" fill={fill} />
        <rect x="58" y="-128" width="122" height="38" rx="19" fill="#111A24" stroke={line} strokeWidth="2" />
        <text x="119" y="-102" textAnchor="middle" className="post-banner__mono" fontSize="17" fill="#5CF4D2">SMELL EVENT</text>
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={-240 + i * 36} cy={84 - ((i * 37) % 23)} r="3.5" fill="#8B7CFF" opacity=".55" />)}
      </>
    ),
    ai: (
      <>
        {(() => {
          const layers = [[-90, -30, 30, 90], [-110, -40, 30, 100].map((y) => y * 0.9), [-50, 50]];
          const xs = [-210, 0, 200];
          const nodes = layers.flatMap((ys, li) => ys.map((y) => ({ x: xs[li]!, y, li })));
          return (
            <>
              {nodes.filter((a) => a.li < 2).flatMap((a) => nodes.filter((b) => b.li === a.li + 1).map((b) => (
                <line key={`${a.x}${a.y}${b.x}${b.y}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={line} strokeWidth="1.5" opacity=".45" />
              )))}
              {nodes.map((n) => <circle key={`${n.x}${n.y}`} cx={n.x} cy={n.y} r={n.li === 2 ? 26 : 18} fill={n.li === 2 ? fill : "#0D131B"} stroke={n.li === 2 ? "none" : line} strokeWidth="3" />)}
            </>
          );
        })()}
      </>
    ),
    api: (
      <>
        <rect x="-250" y="-115" width="390" height="240" rx="16" {...PANEL} />
        <rect x="-250" y="-115" width="390" height="40" rx="16" fill="#111A24" />
        <text x="-226" y="-88" className="post-banner__mono" fontSize="17" fill="#8B95A5">GET /v1/nodes</text>
        {[[-226, -50, 90, "#8B7CFF"], [-126, -50, 140, "#C9D2DE"], [-206, -18, 70, "#5CF4D2"], [-126, -18, 180, "#3A475B"], [-206, 14, 70, "#5CF4D2"], [-126, 14, 120, "#3A475B"], [-206, 46, 70, "#5CF4D2"], [-126, 46, 150, "#3A475B"], [-226, 82, 30, "#8B7CFF"]].map(([x, y, w, c], i) => (
          <rect key={i} x={x as number} y={y as number} width={w as number} height="14" rx="7" fill={c as string} opacity=".85" />
        ))}
        <path d="M150 -10 H200" stroke={line} strokeWidth="4" strokeDasharray="6 7" />
        <rect x="200" y="-60" width="80" height="100" rx="14" {...PANEL} stroke={line} strokeWidth="3" />
        <text x="240" y="0" textAnchor="middle" className="post-banner__mono" fontSize="30" fill="#5CF4D2">{"{ }"}</text>
      </>
    ),
    proof: (
      <>
        {[-195, -65, 65, 195].map((x) => (
          <g key={x}>
            <path d={`M${x} 60 L${x < 0 ? -130 : 130} 0`} stroke={line} strokeWidth="3" />
            <rect x={x - 48} y="60" width="96" height="56" rx="10" {...PANEL} />
            <rect x={x - 30} y="80" width="60" height="10" rx="5" fill="#3A475B" />
            <rect x={x - 30} y="96" width="40" height="8" rx="4" fill="#273244" />
          </g>
        ))}
        {[-130, 130].map((x) => (
          <g key={x}>
            <path d={`M${x} -18 L0 -72`} stroke={line} strokeWidth="3" />
            <circle cx={x} cy="0" r="26" {...PANEL} stroke={line} strokeWidth="3" />
          </g>
        ))}
        <polygon points={hex(0, -88, 46)} fill={fill} />
        <text x="0" y="-81" textAnchor="middle" className="post-banner__mono" fontSize="17" fill="#07090D" fontWeight="700">ROOT</text>
      </>
    ),
    news: (
      <>
        {[150, 115, 80].map((r, i) => <circle key={r} cx="0" cy="0" r={r} fill="none" stroke={line} strokeWidth="2" opacity={0.2 + i * 0.25} />)}
        <circle cx="0" cy="0" r="58" fill="#0D131B" stroke={line} strokeWidth="3" />
        <g transform="translate(-34 -36) scale(1.1)"><MarkGlyph gradientId={`${g}-line`} /></g>
        {[[-210, -60], [220, -40], [-180, 90], [200, 100], [-60, -130], [90, 130]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 6 : 9} fill={fill} opacity=".7" />)}
      </>
    ),
    rewards: (
      <>
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <ellipse cx="-90" cy={90 - i * 34} rx="110" ry="30" fill="#0D131B" stroke={line} strokeWidth="3" />
          </g>
        ))}
        <circle cx="130" cy="-10" r="96" fill="#0D131B" stroke={line} strokeWidth="5" />
        <circle cx="130" cy="-10" r="72" fill={fill} opacity=".18" />
        <text x="130" y="5" textAnchor="middle" className="post-banner__title" fontSize="44" fontWeight="700" fill="#F2F5F9">tROINT</text>
        <path d="M60 -120 l8 -18 l8 18 l18 8 l-18 8 l-8 18 l-8 -18 l-18 -8 Z" fill={fill} />
      </>
    ),
  };
  return <>{art[motif]}</>;
}

const SECTION: Record<string, string> = { news: "News", product: "Product", research: "Research", engineering: "Engineering", guides: "Guides", community: "Community" };

export function PostBanner({ post, size = "card" }: { post: { slug: string; title: string; category: string; tags: string[] }; size?: "card" | "hero" }) {
  const g = `banner-${size}-${post.slug}`;
  const motif = bannerMotif(post);
  const lines = wrapTitle(post.title);
  const titleTop = lines.length === 3 ? 176 : lines.length === 2 ? 196 : 214;
  const art = lines.length === 3 ? 474 : lines.length === 2 ? 452 : 440;
  return (
    <svg className="post-banner" viewBox="0 0 1200 630" role="img" aria-label={post.title} data-motif={motif}>
      <defs>
        <linearGradient id={`${g}-line`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2EF2C1" />
          <stop offset="1" stopColor="#8B7CFF" />
        </linearGradient>
        <linearGradient id={`${g}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2EF2C1" />
          <stop offset="1" stopColor="#8B7CFF" />
        </linearGradient>
        <radialGradient id={`${g}-glow-a`} cx="0.18" cy="0.05" r="0.6">
          <stop offset="0" stopColor="#2EF2C1" stopOpacity=".28" />
          <stop offset="1" stopColor="#2EF2C1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${g}-glow-b`} cx="0.86" cy="1" r="0.65">
          <stop offset="0" stopColor="#8B7CFF" stopOpacity=".34" />
          <stop offset="1" stopColor="#8B7CFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${g}-glow-c`} cx="0.5" cy="0.76" r="0.4">
          <stop offset="0" stopColor="#5C9BFF" stopOpacity=".26" />
          <stop offset="1" stopColor="#5C9BFF" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${g}-dots`} width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill="#F2F5F9" fillOpacity=".07" />
        </pattern>
      </defs>
      <rect width="1200" height="630" fill="#07090D" />
      <rect width="1200" height="630" fill={`url(#${g}-dots)`} />
      <rect width="1200" height="630" fill={`url(#${g}-glow-a)`} />
      <rect width="1200" height="630" fill={`url(#${g}-glow-b)`} />
      <rect width="1200" height="630" fill={`url(#${g}-glow-c)`} />
      <g transform="translate(503.5 44) scale(0.45)"><WordmarkGlyphs gradientId={`${g}-line`} /></g>
      <text x="600" y={titleTop - 58} textAnchor="middle" className="post-banner__mono" fontSize="17" letterSpacing="4" fill="#5CF4D2">{(SECTION[post.category] ?? post.category).toUpperCase()}</text>
      <text x="600" y={titleTop} textAnchor="middle" className="post-banner__title" fontSize="46" fontWeight="650" fill="#F2F5F9" letterSpacing="-1">
        {lines.map((text, i) => <tspan key={i} x="600" dy={i === 0 ? 0 : 56}>{text}</tspan>)}
      </text>
      <g transform={`translate(600 ${art}) scale(${lines.length === 3 ? 0.9 : 1.02})`}>
        <Illustration motif={motif} g={g} />
      </g>
    </svg>
  );
}
