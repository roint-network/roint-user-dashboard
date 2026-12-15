"use client";

import { useState } from "react";

/** Copies an address (donation wallet, contact email); falls back to selecting it when the clipboard is blocked. */
export function CopyAddress({ address, labels, className = "button button--primary button--small", selectId = "donation-address" }: { address: string; labels: { copy: string; copied: string; failed: string }; className?: string; selectId?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(address);
          setState("copied");
        } catch {
          const text = document.getElementById(selectId);
          if (text) window.getSelection()?.selectAllChildren(text);
          setState("failed");
        }
        window.setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "copied" ? `✓ ${labels.copied}` : state === "failed" ? labels.failed : labels.copy}
    </button>
  );
}
