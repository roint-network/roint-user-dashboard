"use client";

import { useCallback, useRef, useState } from "react";

/**
 * The width a chart is drawn at, in CSS pixels: its box's real width, up to `max`. Drawing at the
 * real width (not a fixed viewBox scaled down) keeps axis text at its true size on a phone.
 * `max` until measured, so the server render and wide screens are unchanged.
 */
export function useChartWidth(max: number) {
  const [width, setWidth] = useState(max);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((element: SVGSVGElement | null) => {
    observer.current?.disconnect();
    if (!element) return;
    observer.current = new ResizeObserver(([entry]) => {
      const measured = Math.round(entry?.contentRect.width ?? 0);
      if (measured > 0) setWidth(Math.min(max, Math.max(240, measured)));
    });
    observer.current.observe(element);
  }, [max]);
  return [ref, width] as const;
}
