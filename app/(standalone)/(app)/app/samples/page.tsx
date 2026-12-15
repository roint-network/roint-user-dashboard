import type { Metadata } from "next";
import { SamplesAppPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "Samples" };

export default function Page() {
  return <SamplesAppPage />;
}
