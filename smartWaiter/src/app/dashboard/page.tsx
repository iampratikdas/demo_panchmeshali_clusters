import type { Metadata } from "next";
import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder";

export const metadata: Metadata = {
  title: "Waiter Dashboard — Smart Waiter",
  description: "Protected waiter dashboard workspace.",
};

export default function DashboardPage() {
  return <DashboardPlaceholder />;
}
