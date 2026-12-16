import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { UploadsView } from "./UploadsView";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "All uploads | ROInt.network",
  description: "Every signed upload from ROInt Nodes, newest first, with quality, rewards, and proof status.",
  path: "/explorer/uploads",
  // A changing list of hashes: kept out of results; the uploads themselves are linked from it.
  index: false,
});

export default function UploadsPage() {
  return (
    <main className="site-shell">
      <div className="container">
        <nav className="crumbs pt-6" aria-label="Breadcrumb">
          <Link href="/explorer" className="text-link">Explorer</Link><span aria-hidden="true">›</span>
          <span>Uploads</span>
        </nav>
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <UploadsView />
        </Suspense>
      </div>
    </main>
  );
}
