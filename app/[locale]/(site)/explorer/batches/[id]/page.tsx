import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { BatchView } from "./BatchView";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "On-chain commitment | ROInt.network", description: "A batch of ROInt uploads (or a daily dataset) committed on Peaq, checked live against the chain.", robots: { index: false, follow: true } };

export default function BatchPage({ params }: Props) {
  return (
    <main className="site-shell">
      <div className="container">
        <p className="pt-6 text-sm"><Link href="/explorer#chain" className="text-link">← On-chain</Link></p>
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Content params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Content({ params }: Props) {
  const { id } = await params;
  return <BatchView id={id} />;
}
