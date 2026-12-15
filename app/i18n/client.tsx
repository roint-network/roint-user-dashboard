"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "./config";
import type { ClientMessages } from "./messages";

const I18nContext = createContext<{ locale: Locale; messages: ClientMessages } | null>(null);

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: ClientMessages; children: ReactNode }) {
  return <I18nContext.Provider value={{ locale, messages }}>{children}</I18nContext.Provider>;
}

/** The current language; English outside the localized site (the contributor app). */
export function useLocale(): Locale {
  return useContext(I18nContext)?.locale ?? "en";
}

/** Client-side strings, or null outside the localized site (callers fall back to English). */
export function useMessages(): ClientMessages | null {
  return useContext(I18nContext)?.messages ?? null;
}
