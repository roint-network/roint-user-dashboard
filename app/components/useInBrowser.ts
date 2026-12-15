"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * False on the server and while the page hydrates, true after. For text that depends on the
 * visitor's clock or time zone: the server (UTC) and a visitor in Kathmandu format the same
 * time differently, and React reports the mismatch.
 */
export function useInBrowser(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}
