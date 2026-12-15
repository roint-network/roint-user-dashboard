import type { Metadata } from "next";
import { ApiKeysAppPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "API keys" };

export default function Page() {
  return <ApiKeysAppPage />;
}
