import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/app/components/app/AppPages";
import { AcceptTransfer } from "@/app/components/node/NodeOwnership";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Node transfer" };

export default function Page({ params }: Props) {
  return (
    <>
      <PageHead eyebrow="Node transfer" title="Receive a node" />
      <Suspense fallback={<div className="app-skeleton"><div /></div>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Props) {
  const { id } = await params;
  return <AcceptTransfer nodeId={id} />;
}
