import { EventDetailManager } from "@/components/manager/events/EventDetailManager";

export default async function ManagerEventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  return <EventDetailManager eventId={eventId} />;
}
