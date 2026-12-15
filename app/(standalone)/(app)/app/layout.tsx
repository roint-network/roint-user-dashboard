import type { Metadata } from "next";
import { AppShell } from "@/app/components/app/AppShell";
import { InApp } from "@/app/i18n/Link";

export const metadata: Metadata = {
  title: { default: "ROInt app", template: "%s | ROInt app" },
  description: "Run your ROInt nodes: health, alerts, rewards, AI tasks, and settings.",
  // Per-wallet tool, not content: the public pages (docs, explorer) are what search engines get.
  robots: { index: false, follow: false },
};

/** The contributor app (app.roint.network): wallet-based dashboard with its own shell. */
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return <InApp><AppShell>{children}</AppShell></InApp>;
}
