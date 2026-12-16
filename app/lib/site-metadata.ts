import type { Metadata } from "next";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://roint.network";

/** The project's one public contact address (footer, /about, structured data, security.txt). */
export const CONTACT_EMAIL = "hello@roint.network";

export const SITE_NAME = "ROInt.network";

/** The default social preview (app/opengraph-image.tsx), for every page without its own. */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "ROInt.network: the open network for machine olfaction" };

/** Defaults every page inherits; pages set their own title and description. */
export const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ROInt.network | The open network for machine olfaction",
  applicationName: SITE_NAME,
  keywords: ["machine olfaction", "electronic nose", "e-nose", "gas sensor array", "odour recognition", "open dataset", "DePIN", "Peaq", "air quality", "ESP32", "MQ-135", "open AI"],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "ROInt.network | The open network for machine olfaction",
    description: "Community-built sensor nodes, the Peaq blockchain, and open AI research, working together to teach machines to smell.",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
  description: "Community-built sensor nodes, the Peaq blockchain, and open AI research, working together to teach machines to smell. Open source, public beta.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
  // Google Search Console ownership (public by design: it only proves who controls the site).
  verification: { google: "NW-MJxj15ZvHRS-nHRbZdbOtY_rTPfKLcDr5Q62Ie4U" },
};

/**
 * One page's search and social metadata: title, description, canonical URL, and matching Open
 * Graph and X cards (Next does not copy a page's title into them). `index: false` keeps a page
 * out of results while links on it are still followed (per-node, per-wallet, and tag pages).
 */
export function pageMetadata({ title, description, path, type = "website", index = true, image = OG_IMAGE }: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  index?: boolean;
  image?: { url: string; width?: number; height?: number; alt?: string };
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, title, description, url: path, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
