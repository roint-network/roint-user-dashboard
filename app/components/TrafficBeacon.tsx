"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackView } from "@/app/lib/track";

/** Counts a page view on every navigation (see app/lib/track.ts for what is and isn't sent). */
export function TrafficBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    trackView();
  }, [pathname]);
  return null;
}
