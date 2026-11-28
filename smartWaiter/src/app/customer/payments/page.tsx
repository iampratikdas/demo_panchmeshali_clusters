import { Suspense } from "react";
import { CustomerPaymentsView } from "@/components/customer/payments/CustomerPaymentsView";

export default function CustomerPaymentsPage() {
  return (
    <Suspense fallback={null}>
      <CustomerPaymentsView />
    </Suspense>
  );
}
