"use client";

import Link from "@/app/i18n/Link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NodeAvatar } from "@/app/components/node/NodeAvatar";
import { goTo } from "@/app/lib/hosts";

const REDIRECT_SECONDS = 6;

/** Shown once the network receives the new node's first upload; then opens the node's page. */
export function LiveSuccess({ node, wifiIp }: { node: { id: string; name: string; avatar: string }; wifiIp: string | null }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (paused) return;
    if (seconds <= 0) {
      goTo(router, `/nodes/${node.id}`);
      return;
    }
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, paused, router, node.id]);

  return (
    <dialog ref={dialog} className="modal live-success" onClose={() => setPaused(true)} aria-labelledby="live-success-title">
      <div className="modal__body">
        <div className="live-success__badge" aria-hidden="true">
          <svg viewBox="0 0 80 80" width="88" height="88">
            <circle cx="40" cy="40" r="36" className="live-success__ring" />
            <path d="M24 41.5 35 52.5 57 29" className="live-success__check" />
          </svg>
        </div>
        <h2 id="live-success-title">Your node is live</h2>
        <div className="identity-preview">
          <NodeAvatar avatar={node.avatar} nodeId={node.id} size={48} online />
          <div>
            <b>{node.name}</b>
            <code>{node.id}</code>
          </div>
        </div>
        <ul className="live-success__checks">
          <li>✓ Hardware verified by its own key</li>
          <li>✓ Claimed by your wallet</li>
          <li>✓ On Wi-Fi{wifiIp ? ` as ${wifiIp}` : ""}</li>
          <li>✓ Signed readings are reaching the network</li>
        </ul>
        <p className="text-sm">
          You can unplug it from this computer and power it from any USB charger. Want the blue tick?{" "}
          <Link href={`/app/verify/${node.id}`} className="text-link">Verify with your camera</Link> (optional).
        </p>
        <div className="modal__foot">
          <p className="text-xs text-muted" role="status">{paused ? "Stayed on this page." : `Opening your node in ${seconds}s…`}</p>
          <button type="button" className="button button--secondary" onClick={() => window.location.reload()}>Add another node</button>
          {!paused && <button type="button" className="button button--secondary" onClick={() => setPaused(true)}>Stay here</button>}
          {/* The main action takes focus when the dialog opens. */}
          <Link href={`/nodes/${node.id}`} className="button button--primary" autoFocus>Open node now</Link>
        </div>
      </div>
    </dialog>
  );
}
