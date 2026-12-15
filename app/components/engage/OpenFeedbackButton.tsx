"use client";

import type { ReactNode } from "react";
import { openFeedback } from "./post";

/** A button that opens the site-wide feedback dialog. */
export function OpenFeedbackButton({ className, children }: { className?: string; children: ReactNode }) {
  return <button type="button" className={className} onClick={openFeedback}>{children}</button>;
}
