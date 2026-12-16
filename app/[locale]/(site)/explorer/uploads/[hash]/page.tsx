import type { Metadata } from "next";
import Link from "@/app/i18n/Link";
import { Suspense } from "react";
import { UploadView } from "./UploadView";

type Props = { params: Promise<{ hash: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { hash } = await params;
  return { title: `Upload ${hash.slice(0, 10)}… | ROInt.network`, description: "A signed ROInt node upload, its readings, quality, reward, and Merkle proof.", robots: { index: false, follow: true } };
}

export default function UploadPage({ params }: Props) {
  return (
    <main className="site-shell">
      <div className="container">
        <p className="text-sm"><Link href="/explorer#uploads" className="text-link">← All uploads</Link></p>
        <Suspense fallback={<header className="page-head"><p className="eyebrow">Upload</p></header>}>
          <UploadContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function UploadContent({ params }: Props) {
  const { hash } = await params;
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">Signed upload</p>
        <h1 className="mono text-3xl" title={hash}>{hash.slice(0, 12)}…{hash.slice(-6)}</h1>
      </header>
      <UploadView hash={hash} />
    </>
  );
}
