import { Suspense } from "react";
import { Announcement } from "@/app/components/Announcement";
import { Spotlight } from "@/app/components/engage/Spotlight";
import { LanguageNotices } from "@/app/components/LanguageNotices";
import { SiteFooter } from "@/app/components/SiteFooter";
import { SiteHeader } from "@/app/components/SiteHeader";

/** The public site: landing, explorer, docs, research, public node and contributor pages. */
export default function SiteLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <>
      <SiteHeader />
      <Announcement />
      {/* Reads the URL: in a Suspense boundary so pages still prerender. */}
      <Suspense fallback={null}>
        <LanguageNotices />
      </Suspense>
      {children}
      <SiteFooter />
      <Spotlight />
    </>
  );
}
