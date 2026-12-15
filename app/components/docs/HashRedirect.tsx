"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { localizePath } from "@/app/i18n/config";
import { useLocale } from "@/app/i18n/client";

/** Sends old one-page anchors (/developers/reference#listNodes) to the page that now holds them. */
export function HashRedirect({ targets }: { targets: Record<string, string> }) {
  const router = useRouter();
  const locale = useLocale();
  useEffect(() => {
    const target = targets[window.location.hash.slice(1)];
    if (target) router.replace(localizePath(target, locale));
  }, [router, targets, locale]);
  return null;
}
