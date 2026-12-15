import type { Metadata } from "next";
import { NodesPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "My nodes" };

export default function Page() {
  return <NodesPage />;
}
