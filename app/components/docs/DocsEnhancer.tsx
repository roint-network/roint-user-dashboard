"use client";

import { useEffect } from "react";
import { useMessages } from "@/app/i18n/client";

const LANG_KEY = "roint:docs-lang";

function selectTab(group: Element, label: string): boolean {
  const buttons = [...group.querySelectorAll<HTMLButtonElement>("[data-tab]")];
  const target = buttons.find((button) => button.textContent === label);
  if (!target) return false;
  for (const button of buttons) button.setAttribute("aria-selected", String(button === target));
  for (const panel of group.querySelectorAll<HTMLElement>("[data-panel]")) panel.hidden = panel.dataset.panel !== target.dataset.tab;
  return true;
}

/**
 * Behaviour for code blocks rendered by dev-render.ts: Copy buttons, and language tabs that
 * switch together across the page and are remembered (per browser).
 */
export function DocsEnhancer() {
  const copied = useMessages()?.docs.copied ?? "Copied";
  useEffect(() => {
    const applyPreference = () => {
      try {
        const saved = window.localStorage.getItem(LANG_KEY);
        if (saved) document.querySelectorAll("[data-tabs]").forEach((group) => selectTab(group, saved));
      } catch {}
    };
    applyPreference();
    // Client-side navigation swaps the page content: re-apply to new blocks.
    const observer = new MutationObserver(applyPreference);
    observer.observe(document.querySelector(".dx__main") ?? document.body, { childList: true, subtree: true });

    const onClick = async (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const tab = target.closest<HTMLButtonElement>("[data-tab]");
      if (tab) {
        const label = tab.textContent ?? "";
        document.querySelectorAll("[data-tabs]").forEach((group) => selectTab(group, label));
        try { window.localStorage.setItem(LANG_KEY, label); } catch {}
        return;
      }
      const copy = target.closest<HTMLButtonElement>("[data-copy]");
      if (copy) {
        const block = copy.closest(".code");
        const code = block?.querySelector<HTMLElement>("pre:not([hidden]) code")?.innerText ?? "";
        const label = copy.dataset.label ?? (copy.dataset.label = copy.textContent ?? "Copy");
        try {
          await navigator.clipboard.writeText(code);
          copy.textContent = copied;
        } catch {
          copy.textContent = "Press ⌘C";
        }
        window.setTimeout(() => { copy.textContent = label; }, 1600);
      }
    };
    document.addEventListener("click", onClick);
    return () => {
      observer.disconnect();
      document.removeEventListener("click", onClick);
    };
  }, [copied]);
  return null;
}
