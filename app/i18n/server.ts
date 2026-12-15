import "server-only";

import { locale as rootLocale } from "next/root-params";
import { cache } from "react";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { loadMessages, type Messages } from "./messages";

/** The language of the page being rendered (from the /[locale] segment). */
export async function getLocale(): Promise<Locale> {
  const value = await rootLocale();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

const messagesFor = cache((locale: Locale) => loadMessages(locale));

/** The current language's messages, with English for anything not translated yet. */
export async function getMessages(): Promise<Messages> {
  return messagesFor(await getLocale());
}
