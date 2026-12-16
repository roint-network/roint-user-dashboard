import type { Metadata } from "next";
import { LogoMark } from "@/app/components/Logo";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Brand kit | ROInt.network",
  description: "The ROInt.network logo, icons, social images, colors, and type, with usage notes. Free to use when writing about or integrating with ROInt.",
  path: "/brand",
});

const B = "/brand";

const LOGOS: { name: string; note: string; preview: string; bg: "light" | "dark" | "brand"; files: [string, string][] }[] = [
  { name: "Logo", note: "The wordmark: the linked R is its first letter. For light backgrounds.", preview: `${B}/roint-logo.svg`, bg: "light", files: [["SVG", `${B}/roint-logo.svg`]] },
  { name: "Logo, reversed", note: "For dark backgrounds.", preview: `${B}/roint-logo-white.svg`, bg: "dark", files: [["SVG", `${B}/roint-logo-white.svg`]] },
  { name: "Logo, one color", note: "Print, stamps, and single-ink use.", preview: `${B}/roint-logo-black.svg`, bg: "light", files: [["SVG", `${B}/roint-logo-black.svg`]] },
  { name: "Mark", note: "The R on its own, for icons only. Never put it next to the wordmark.", preview: `${B}/roint-mark.svg`, bg: "dark", files: [["SVG", `${B}/roint-mark.svg`], ["White", `${B}/roint-mark-white.svg`], ["Black", `${B}/roint-mark-black.svg`]] },
  { name: "App icon", note: "Favicons, app stores, wallet and ecosystem listings.", preview: `${B}/roint-icon.svg`, bg: "light", files: [["SVG", `${B}/roint-icon.svg`], ["PNG 512", `${B}/roint-icon-512.png`]] },
  { name: "App icon, gradient", note: "When the icon sits on a dark interface.", preview: `${B}/roint-icon-gradient.svg`, bg: "dark", files: [["SVG", `${B}/roint-icon-gradient.svg`]] },
];

const SOCIAL: { name: string; size: string; file: string; wide?: boolean }[] = [
  { name: "Profile picture, gradient", size: "1024 × 1024 · LinkedIn, Facebook, X, Peaq", file: `${B}/roint-avatar-gradient-1024.png` },
  { name: "Profile picture, dark", size: "1024 × 1024 · Discord, Telegram, GitHub", file: `${B}/roint-avatar-dark-1024.png` },
  { name: "LinkedIn cover", size: "1584 × 396", file: `${B}/linkedin-banner-1584x396.png`, wide: true },
  { name: "Facebook cover", size: "1640 × 624", file: `${B}/facebook-cover-1640x624.png`, wide: true },
  { name: "X header", size: "1500 × 500", file: `${B}/x-header-1500x500.png`, wide: true },
  { name: "Share card", size: "1200 × 630 · articles, press, decks", file: `${B}/social-card-1200x630.png`, wide: true },
];

const COLORS = [
  { name: "Scent Mint", hex: "#2EF2C1", ink: "#07090D" },
  { name: "Neural Violet", hex: "#8B7CFF", ink: "#07090D" },
  { name: "Ink", hex: "#07090D", ink: "#F2F5F9" },
  { name: "Paper", hex: "#F2F5F9", ink: "#07090D" },
];

export default function BrandPage() {
  return (
    <main className="site-shell">
      <div className="container pb-16">
        <header className="page-head">
          <p className="eyebrow m-0">Brand kit</p>
          <h1>The <span className="gradient-text">linked R</span></h1>
          <p className="lead">
            The ROInt.network logo, icons, and social images. Use them freely to write about ROInt, list it in an ecosystem,
            or show that your project works with it.
          </p>
        </header>

        <section className="brand-story card" aria-labelledby="mark-heading">
          <div className="brand-story__mark"><LogoMark size={176} /></div>
          <div>
            <h2 id="mark-heading">One letter, three layers</h2>
            <ul>
              <li><b>R</b> for ROInt, drawn on a 64-unit grid at the weight of Geist Bold, so it is also the first letter of the wordmark.</li>
              <li><b>A block.</b> The bowl is half a hexagon: the verifiable record on Peaq.</li>
              <li><b>A link and a node.</b> The leg is separate, a chain link ending in a node: every sensor that joins the network.</li>
            </ul>
            <p>Brand gradient from Scent Mint to Neural Violet, set in Geist.</p>
          </div>
        </section>

        <h2 className="brand-h2">Logos</h2>
        <div className="brand-grid">
          {LOGOS.map((logo) => (
            <figure key={logo.name} className="brand-tile">
              <div className="brand-tile__preview" data-bg={logo.bg}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG previews */}
                <img src={logo.preview} alt={`${logo.name} preview`} />
              </div>
              <figcaption>
                <b>{logo.name}</b>
                <span>{logo.note}</span>
                <span className="brand-tile__files">{logo.files.map(([label, href]) => <a key={href} href={href} download>{label}</a>)}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <h2 className="brand-h2">Social profiles</h2>
        <div className="brand-grid brand-grid--social">
          {SOCIAL.map((item) => (
            <figure key={item.file} className="brand-tile" data-wide={item.wide ? "" : undefined}>
              <div className="brand-tile__preview brand-tile__preview--image">
                {/* eslint-disable-next-line @next/next/no-img-element -- full-size downloads */}
                <img src={item.file} alt={`${item.name} preview`} loading="lazy" />
              </div>
              <figcaption>
                <b>{item.name}</b>
                <span>{item.size}</span>
                <span className="brand-tile__files"><a href={item.file} download>PNG</a></span>
              </figcaption>
            </figure>
          ))}
        </div>

        <h2 className="brand-h2">Color and type</h2>
        <div className="brand-colors">
          {COLORS.map((color) => (
            <div key={color.hex} className="brand-color" style={{ background: color.hex, color: color.ink }}>
              <b>{color.name}</b>
              <code>{color.hex}</code>
            </div>
          ))}
          <div className="brand-color brand-color--type">
            <b>Geist</b>
            <span>Bold for “ROInt”, Medium for “.network”. Geist Mono for data.</span>
          </div>
        </div>

        <h2 className="brand-h2">Using the logo</h2>
        <div className="grid-2 brand-rules">
          <div className="card">
            <h3>Do</h3>
            <ul>
              <li>Leave clear space around the logo at least as wide as the node dot.</li>
              <li>Use the reversed logo or the gradient mark on dark backgrounds.</li>
              <li>Write the name as <b>ROInt.network</b> or <b>ROInt</b>.</li>
              <li>Use the wordmark where there is room, and the R alone only as an icon or avatar.</li>
            </ul>
          </div>
          <div className="card">
            <h3>Don&apos;t</h3>
            <ul>
              <li>Redraw, stretch, rotate, or outline the mark.</li>
              <li>Put the R next to the wordmark (that reads “RROInt”), or join the leg to the bowl.</li>
              <li>Recolor it outside the brand colors, or put the gradient on a busy photo.</li>
              <li>Use the logo to suggest that ROInt endorses your product.</li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
