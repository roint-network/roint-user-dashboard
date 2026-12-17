"use client";

import { useState } from "react";
import { useMessages } from "@/app/i18n/client";

/** Copies the page as Markdown (handy for pasting into an AI assistant or an issue). */
export function CopyMarkdown({ markdown }: { markdown: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const t = useMessages()?.docs;
  return (
    <button
      type="button"
      className="dx-copy-page"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(markdown);
          setState("copied");
        } catch {
          setState("failed");
        }
        window.setTimeout(() => setState("idle"), 1800);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>
      {state === "copied" ? (t?.copied ?? "Copied") : state === "failed" ? (t?.copyFailed ?? "Copy failed") : (t?.copyMarkdown ?? "Copy Markdown")}
    </button>
  );
}
