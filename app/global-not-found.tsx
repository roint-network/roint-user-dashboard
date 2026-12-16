import type { Metadata } from "next";
import Link from "next/link";
import { RootDocument } from "@/app/components/RootDocument";
import { baseMetadata } from "@/app/lib/site-metadata";

// It sits outside every layout, so it takes the site defaults (metadataBase included) itself.
export const metadata: Metadata = { ...baseMetadata, title: "Page not found | ROInt.network", robots: { index: false, follow: true } };

/** 404 for URLs outside every root layout (the localized site has its own, translated 404). */
export default function GlobalNotFound() {
  return (
    <RootDocument lang="en">
      <main className="site-shell">
        <div className="container">
          <header className="page-head">
            <p className="eyebrow">404</p>
            <h1>Page not found</h1>
            <p className="lead">This page doesn&apos;t exist or has moved.</p>
            <div className="button-row">
              <Link href="/" className="button button--primary">Go home</Link>
              <Link href="/app" className="button button--secondary">Open the app</Link>
            </div>
          </header>
        </div>
      </main>
    </RootDocument>
  );
}
