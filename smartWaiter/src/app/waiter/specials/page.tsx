import type { Metadata } from "next";
import { PlaceholderRouteView } from "@/components/waiter/common/PlaceholderRouteView";

export const metadata: Metadata = {
  title: "Today's Specials — Smart Waiter",
  description: "Daily chef highlights and seasonal offers.",
};

export default function SpecialsPlaceholderPage() {
  return (
    <PlaceholderRouteView
      icon="specials"
      eyebrow="Chef's Board · Coming Next"
      title="Today's Specials"
      description="This placeholder reserves the daily specials board curated by the kitchen team, featuring limited-batch dishes, tasting notes, and promotional table pairings."
      upcomingHighlights={[
        "Chef-curated daily highlights with remaining portion counts",
        "Allergen & dietary guidance for quick tableside answers",
        "Seasonal combo offers synchronized from the Manager App",
      ]}
    />
  );
}
