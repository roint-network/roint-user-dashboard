import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { CommitmentsView } from "./CommitmentsView";

export const metadata: Metadata = {
  title: "All commitments | ROInt.network",
  description: "Every Merkle batch of ROInt uploads and every daily open dataset committed on Peaq, with blocks and transactions.",
};

export default function CommitmentsPage() {
  return (
    <main className="site-shell">
      <div className="container">
        <nav className="crumbs pt-6" aria-label="Breadcrumb">
          <Link href="/explorer" className="text-link">Explorer</Link><span aria-hidden="true">›</span>
          <Link href="/explorer#chain" className="text-link">On-chain</Link><span aria-hidden="true">›</span>
          <span>Commitments</span>
        </nav>
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <CommitmentsView />
        </Suspense>
      </div>
    </main>
  );
}
