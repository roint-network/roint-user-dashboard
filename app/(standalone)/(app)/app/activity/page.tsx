import type { Metadata } from "next";
import { ActivityPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return <ActivityPage />;
}
