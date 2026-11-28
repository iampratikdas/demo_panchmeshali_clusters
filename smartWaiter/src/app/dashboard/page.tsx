import type { Metadata } from "next";
import { DashboardEntry } from "@/components/dashboard/DashboardEntry";

export const metadata: Metadata = {
  title: "Workspace Entry — Smart Waiter",
  description: "Role-based dashboard entry for Smart Waiter.",
};

export default function DashboardPage() {
  return <DashboardEntry />;
}
