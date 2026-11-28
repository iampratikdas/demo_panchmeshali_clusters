import type { Metadata } from "next";
import { PlaceholderRouteView } from "@/components/waiter/common/PlaceholderRouteView";

export const metadata: Metadata = {
  title: "Active Orders — Smart Waiter",
  description: "Live kitchen ticket tracker (coming in next phase).",
};

export default function ActiveOrdersPlaceholderPage() {
  return (
    <PlaceholderRouteView
      icon="active-orders"
      eyebrow="Live Floor Tracking · Coming Next"
      title="Active Orders"
      description="This placeholder reserves the dedicated active order board for tracking kitchen prep stages, manager confirmations, and ready-to-serve alerts across your assigned tables."
      upcomingHighlights={[
        "Live ticket timeline from Pending to Ready & Served",
        "Course-by-course kitchen pacing and priority alerts",
        "Quick modification requests synced with the Manager App",
      ]}
    />
  );
}
