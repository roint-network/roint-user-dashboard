import type { Metadata } from "next";
import { RootDocument } from "@/app/components/RootDocument";
import { LOCALE_CODES, localeInfo } from "@/app/i18n/config";
import { clientMessages } from "@/app/i18n/messages";
import { getLocale, getMessages } from "@/app/i18n/server";
import { baseMetadata } from "@/app/lib/site-metadata";

export function generateStaticParams() {
  return LOCALE_CODES.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  // Pages that aren't translated yet exist in every language with English content: only the
  // English page is indexed. Translated pages override this with their own alternates.
  return locale === "en" ? baseMetadata : { ...baseMetadata, robots: { index: false, follow: true } };
}

/** Root layout of the public site in every language: /explorer (English), /fr/explorer, … */
export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <RootDocument lang={localeInfo(locale).hreflang} dir={localeInfo(locale).dir} i18n={{ locale, messages: clientMessages(messages) }}>
      {children}
    </RootDocument>
  );
}
