import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Explorer } from "@/app/components/explorer/Explorer";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Live e-nose network explorer | ROInt.network",
  description: "Live ROInt network explorer: every ESP32 node, its wallet, city, air signal, smell events, rewards, and on-chain proofs, in real time.",
  path: "/explorer",
});

export default function ExplorerPage() {
  return (
    <main className="site-shell">
      <div className="container">
        <header className="page-head page-head--row page-head--compact">
          <div>
            <p className="eyebrow">Explorer</p>
            <h1>Explore the <span className="gradient-text">ROInt network</span></h1>
            <p className="lead">Every node, signed upload, smell event, and on-chain batch, live as it happens.</p>
          </div>
          <Link href="/app/add" className="button button--primary">Add your node →</Link>
        </header>
        <Explorer />
      </div>
    </main>
  );
}
