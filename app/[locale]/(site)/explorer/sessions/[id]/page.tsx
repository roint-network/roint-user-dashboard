import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { SessionPublic } from "./SessionPublic";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Sample session | ROInt.network", description: "A signed, guided recording of a named sample, with every validation check.", robots: { index: false, follow: true } };

export default function SessionPage({ params }: Props) {
  return (
    <main className="site-shell">
      <div className="container">
        <p className="pt-6 text-sm"><Link href="/explorer#samples" className="text-link">← Samples</Link></p>
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Content params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Content({ params }: Props) {
  const { id } = await params;
  return <SessionPublic id={id} />;
}
