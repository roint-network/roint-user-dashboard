import type { Metadata } from "next";
import { HomePage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "Home" };

export default function Page() {
  return <HomePage />;
}
