import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { CommitmentsView } from "./CommitmentsView";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "On-chain commitments on Peaq | ROInt.network",
  description: "Every Merkle batch of ROInt uploads and every daily open dataset committed on the Peaq blockchain, with blocks and transactions.",
  path: "/explorer/commitments",
});

export default function CommitmentsPage() {
  return (
    <main className="site-shell">
      <div className="container">
        <nav className="crumbs pt-6" aria-label="Breadcrumb">
          <Link href="/explorer" className="text-link">Explorer</Link><span aria-hidden="true">›</span>
          <Link href="/explorer#chain" className="text-link">On-chain</Link><span aria-hidden="true">›</span>
          <span>Commitments</span>
        </nav>
        {/* The heading and intro are in the first HTML too, so search engines get them before the live data. */}
        <Suspense fallback={<header className="page-head"><h1>Commitments</h1><p className="lead">Every 10 minutes all new uploads are sealed into one Merkle root, and every finished day is published as an open dataset. Each one is a transaction on Peaq that can&apos;t be changed afterwards.</p><p className="text-muted">Loading…</p></header>}>
          <CommitmentsView />
        </Suspense>
      </div>
    </main>
  );
}
