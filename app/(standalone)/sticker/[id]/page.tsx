import type { Metadata } from "next";
import { Suspense } from "react";
import { Sticker } from "./Sticker";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Node sticker | ROInt.network", robots: { index: false } };

/** A printable QR sticker for one node: put it on the device; scanning it verifies and opens the node page. */
export default function StickerPage({ params }: Props) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { id } = await params;
  return <Sticker id={id} />;
}
