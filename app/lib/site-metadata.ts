import type { Metadata } from "next";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://roint.network";

/** The project's one public contact address (footer, /about, structured data, security.txt). */
export const CONTACT_EMAIL = "hello@roint.network";

/** Defaults every page inherits; pages set their own title and description. */
export const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ROInt.network | The open network for machine olfaction",
  applicationName: "ROInt.network",
  keywords: ["machine olfaction", "electronic nose", "DePIN", "Peaq", "air quality", "ESP32", "MQ-135", "open data", "open AI"],
  openGraph: {
    type: "website",
    siteName: "ROInt.network",
    title: "ROInt.network | The open network for machine olfaction",
    description: "Community-built sensor nodes, the Peaq blockchain, and open AI research, working together to teach machines to smell.",
  },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
  description: "Community-built sensor nodes, the Peaq blockchain, and open AI research, working together to teach machines to smell. Open source, public beta.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
};
