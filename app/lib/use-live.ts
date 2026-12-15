"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveActivity, LiveAnchor, LiveUpload } from "./live.ts";

export type LiveStatus = "connecting" | "live" | "reconnecting" | "unsupported";

export type LiveHandlers = {
  onUpload?: (upload: LiveUpload) => void;
  onActivity?: (activity: LiveActivity) => void;
  onAnchor?: (anchor: LiveAnchor) => void;
};

/**
 * Keeps one Server-Sent Events connection to /api/network/stream open while mounted.
 * The browser reconnects by itself after drops; `status` reflects the connection.
 */
export function useLiveStream(handlers: LiveHandlers, node?: string) {
  const [status, setStatus] = useState<LiveStatus>(() => (typeof window !== "undefined" && typeof EventSource === "undefined" ? "unsupported" : "connecting"));
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource(`/api/network/stream${node ? `?node=${node}` : ""}`);
    const on = <T,>(name: string, handle: (data: T) => void) =>
      source.addEventListener(name, (event) => {
        try {
          handle(JSON.parse((event as MessageEvent<string>).data) as T);
          setLastEventAt(Date.now());
        } catch {
          // ignore a malformed message rather than drop the connection
        }
      });
    source.addEventListener("hello", () => setStatus("live"));
    source.onerror = () => setStatus("reconnecting");
    on<LiveUpload>("upload", (data) => ref.current.onUpload?.(data));
    on<LiveActivity>("activity", (data) => ref.current.onActivity?.(data));
    on<LiveAnchor>("anchor", (data) => ref.current.onAnchor?.(data));
    return () => source.close();
  }, [node]);

  return { status, lastEventAt };
}

/** Re-renders every `ms` so "x seconds ago" labels and sliding live charts stay current. */
export function useNow(ms = 1000): number {
  // Starts at 0 so prerendering never bakes in a time; the first tick follows right after mount.
  const [now, setNow] = useState(0);
  useEffect(() => {
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), ms);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [ms]);
  return now;
}
