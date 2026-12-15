import type { Metadata } from "next";
import { RootDocument } from "@/app/components/RootDocument";
import { baseMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = baseMetadata;

/** Root layout for pages outside the localized site: the contributor app and node stickers (English). */
export default function StandaloneLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
