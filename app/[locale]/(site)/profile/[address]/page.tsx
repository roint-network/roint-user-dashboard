import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicProfile } from "@/app/components/wallet/PublicProfile";

type Props = { params: Promise<{ address: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { address } = await params;
  return { title: `Contributor ${address.slice(0, 8)}… | ROInt.network`, description: "Nodes, node health, rewards, rank, and AI contributions of a ROInt contributor.", robots: { index: false, follow: true } };
}

export default function WalletPage({ params }: Props) {
  return (
    <main className="site-shell">
      <div className="container">
        <Suspense fallback={<div className="card"><p className="text-muted">Loading profile…</p></div>}>
          <WalletContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function WalletContent({ params }: Props) {
  const { address } = await params;
  return <PublicProfile address={address} />;
}
