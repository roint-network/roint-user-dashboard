import { ImageResponse } from "next/og";
import { OgWordmark } from "@/app/components/Logo";

const size = { width: 1200, height: 630 };

// A plain route, not the opengraph-image file convention: pages link it explicitly
// (OG_IMAGE in app/lib/site-metadata.ts), so Next doesn't attach it to 404s and other
// pages outside the site layouts, where it has no metadataBase to resolve it against.
/** The default social preview (/opengraph-image) for every page without its own. */
export function GET() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 28, width: "100%", height: "100%", padding: "72px", background: "#07090D", color: "#F2F5F9", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", right: -160, bottom: -260, width: 820, height: 820, borderRadius: 820, background: "radial-gradient(circle, rgba(46,242,193,0.25) 0%, rgba(139,124,255,0.18) 45%, rgba(7,9,13,0) 70%)", display: "flex" }} />
        <div style={{ display: "flex" }}><OgWordmark height={56} /></div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>The open network for machine olfaction</div>
        <div style={{ display: "flex", fontSize: 30, color: "#A8B2C1", maxWidth: 900 }}>Community sensor nodes · verifiable data on Peaq · open AI</div>
      </div>
    ),
    size,
  );
}
