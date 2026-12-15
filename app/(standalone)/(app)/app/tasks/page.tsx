import type { Metadata } from "next";
import { TasksPage } from "@/app/components/app/AppPages";

export const metadata: Metadata = { title: "AI tasks" };

export default function Page() {
  return <TasksPage />;
}
