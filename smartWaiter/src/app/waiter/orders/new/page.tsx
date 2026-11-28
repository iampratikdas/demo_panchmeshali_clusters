import type { Metadata } from "next";
import { PlaceholderRouteView } from "@/components/waiter/common/PlaceholderRouteView";

export const metadata: Metadata = {
  title: "New Order — Smart Waiter",
  description: "Tableside order intake workspace (coming in next phase).",
};

export default function NewOrderPlaceholderPage() {
  return (
    <PlaceholderRouteView
      icon="new-order"
      eyebrow="Order Intake · Coming Next"
      title="New Customer Order"
      description="This placeholder reserves the full tableside order builder where waiters will select table numbers, customize dish ingredients, apply smart add-ons, and submit tickets to the Manager Application."
      upcomingHighlights={[
        "Interactive table selector & guest count assignment",
        "Ingredient-level add/remove modifiers and portion controls",
        "One-tap inclusion of Smart Suggestions & popular combos",
      ]}
    />
  );
}
