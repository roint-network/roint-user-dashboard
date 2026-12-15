import { Geist, Geist_Mono, Noto_Sans_Thai } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { themeScript } from "@/app/components/ThemeToggle";
import { TrafficBeacon } from "@/app/components/TrafficBeacon";
import { AnalyticsConsent } from "@/app/components/AnalyticsConsent";
import { FeedbackButton } from "@/app/components/engage/FeedbackButton";
import { Web3Providers } from "@/app/providers/Web3Providers";
import { I18nProvider } from "@/app/i18n/client";
import type { Locale } from "@/app/i18n/config";
import type { ClientMessages } from "@/app/i18n/messages";
import "@/app/globals.css";

// latin-ext covers Turkish (ğ, ş, İ) and the rest of the site's Latin-script languages.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });
// Geist has no Thai letters; this fills them in. Not preloaded: its unicode-range means the file
// is only downloaded on pages that show Thai text.
const notoThai = Noto_Sans_Thai({ variable: "--font-thai", subsets: ["thai"], preload: false });

/** The <html> document shared by both root layouts (the localized site and the contributor app). */
export function RootDocument({ lang, dir = "ltr", i18n, children }: { lang: string; dir?: "ltr" | "rtl"; i18n?: { locale: Locale; messages: ClientMessages }; children: ReactNode }) {
  const page = (
    <>
      {children}
      <AnalyticsConsent />
      {/* Reads the URL: in a Suspense boundary so pages still prerender. */}
      <Suspense fallback={null}><FeedbackButton /></Suspense>
    </>
  );
  return (
    <html lang={lang} dir={dir} className={`${geistSans.variable} ${geistMono.variable} ${notoThai.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Web3Providers>
          {/* The language wraps the feedback button and consent banner too, not just the page. */}
          {i18n ? <I18nProvider locale={i18n.locale} messages={i18n.messages}>{page}</I18nProvider> : page}
        </Web3Providers>
        <Suspense fallback={null}><TrafficBeacon /></Suspense>
      </body>
    </html>
  );
}
