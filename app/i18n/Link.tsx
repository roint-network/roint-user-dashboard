"use client";

import NextLink from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { appHref, isAppPath, siteHref } from "@/app/lib/hosts";
import { localizePath } from "./config";
import { useLocale } from "./client";

/** True inside the contributor app, whose public-site links must leave the app host. */
const InAppContext = createContext(false);

export function InApp({ children }: { children: ReactNode }) {
  return <InAppContext.Provider value>{children}</InAppContext.Provider>;
}

/**
 * next/link that keeps the visitor in their language ("/explorer" → "/fr/explorer" on French
 * pages) and sends each path to the host it lives on: "/app/…" to the app host, and, from inside
 * the app, public pages to the main site (see app/lib/hosts.ts).
 */
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const inApp = useContext(InAppContext);
  let target = href;
  if (typeof href === "string") {
    if (isAppPath(href)) target = appHref(href);
    else target = inApp ? siteHref(localizePath(href, locale)) : localizePath(href, locale);
  }
  return <NextLink href={target} {...props} />;
}
