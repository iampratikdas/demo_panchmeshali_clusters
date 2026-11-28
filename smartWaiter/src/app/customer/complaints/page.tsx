import { Suspense } from "react";
import { CustomerComplaintsView } from "@/components/customer/complaints/CustomerComplaintsView";

export default function CustomerComplaintsPage() {
  return (
    <Suspense fallback={null}>
      <CustomerComplaintsView />
    </Suspense>
  );
}
