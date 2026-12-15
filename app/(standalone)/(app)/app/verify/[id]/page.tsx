import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/app/components/app/AppPages";
import { VerifyFlow } from "@/app/components/node/VerifyFlow";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Verify node" };

export default function Page({ params }: Props) {
  return (
    <>
      <PageHead eyebrow="Verify node · optional" title="Get the blue tick" lead="Scan your node's QR sticker and take two live photos. An operator reviews them; verified nodes show a blue tick on the explorer and leaderboard." />
      <Suspense fallback={<div className="app-skeleton"><div /><div /></div>}>
        <Flow params={params} />
      </Suspense>
    </>
  );
}

async function Flow({ params }: Props) {
  const { id } = await params;
  return <VerifyFlow nodeId={id} />;
}
