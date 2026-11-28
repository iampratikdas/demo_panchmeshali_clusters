import { Suspense } from "react";
import { CustomerReviewsView } from "@/components/customer/reviews/CustomerReviewsView";

export default function CustomerReviewsPage() {
  return (
    <Suspense fallback={null}>
      <CustomerReviewsView />
    </Suspense>
  );
}
