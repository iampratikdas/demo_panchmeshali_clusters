import { CustomerEventDetailView } from "@/components/customer/events/CustomerEventDetailView";

export default async function CustomerEventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  return <CustomerEventDetailView eventId={eventId} />;
}
