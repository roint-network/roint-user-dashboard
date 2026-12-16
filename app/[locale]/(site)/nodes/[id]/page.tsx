import type { Metadata } from "next";
import { Suspense } from "react";
import { NodeView } from "./NodeView";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  // One page per node (many simulated): kept out of results; the explorer and datasets are what to find.
  return { title: `Node ${id} | ROInt.network`, description: `Live status and readings for ROInt node ${id}.`, robots: { index: false, follow: true } };
}

export default function NodePage({ params }: Props) {
  return (
    <main className="site-shell">
      <div className="container">
        <Suspense fallback={<header className="page-head"><p className="eyebrow">ROInt node</p></header>}>
          <NodeContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function NodeContent({ params }: Props) {
  const { id } = await params;
  return <NodeView id={id} />;
}
