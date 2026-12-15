import type { Metadata } from "next";
import { SettingsPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsPage />;
}
