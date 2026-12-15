"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Wordmark } from "@/app/components/Logo";
import { NodeAvatar } from "@/app/components/node/NodeAvatar";

export function Sticker({ id }: { id: string }) {
  const [node, setNode] = useState<{ name: string; avatar: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void fetch(`/api/nodes/${id}`)
      .then((response) => response.json() as Promise<{ name?: string; avatar?: string; error?: string }>)
      .then((data) => (data.name ? setNode({ name: data.name, avatar: data.avatar ?? "" }) : setError(data.error ?? "Node not found.")))
      .catch(() => setError("Node not found."));
    // High error correction so the code still reads when the sticker is small or scuffed.
    void QRCode.toDataURL(`${window.location.origin}/nodes/${id}`, { margin: 1, width: 600, errorCorrectionLevel: "H", color: { dark: "#07090D", light: "#FFFFFF" } }).then(setQr);
  }, [id]);
  if (error) return <main className="sticker-page"><p>{error}</p></main>;
  return (
    <main className="sticker-page">
      <div className="sticker-page__bar">
        <p>Print at 100% and cut along the border. About 5 × 6 cm.</p>
        <button type="button" className="button button--primary" onClick={() => window.print()} disabled={!qr || !node}>Print</button>
      </div>
      <div className="sticker">
        <div className="sticker__head"><Wordmark className="sticker__logo" /> node</div>
        {qr && <Image src={qr} alt={`QR code for node ${id}`} width={300} height={300} unoptimized />}
        {node && <div className="sticker__name"><NodeAvatar avatar={node.avatar} nodeId={id} size={18} /> {node.name}</div>}
        <code>{id}</code>
      </div>
    </main>
  );
}
