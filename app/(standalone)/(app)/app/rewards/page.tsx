import type { Metadata } from "next";
import { RewardsPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "Rewards" };

export default function Page() {
  return <RewardsPage />;
}
