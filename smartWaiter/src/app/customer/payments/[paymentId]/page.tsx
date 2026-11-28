import { PaymentReceiptView } from "@/components/customer/payments/PaymentReceiptView";

export default async function CustomerPaymentReceiptPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  const { paymentId } = await params;
  return <PaymentReceiptView paymentId={paymentId} />;
}
