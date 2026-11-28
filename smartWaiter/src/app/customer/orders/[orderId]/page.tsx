import { Suspense } from "react";
import { CustomerOrderDetailView } from "@/components/customer/orders/CustomerOrderDetailView";

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return (
    <Suspense fallback={null}>
      <CustomerOrderDetailView orderId={orderId} />
    </Suspense>
  );
}
