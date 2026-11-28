import { CustomerProfileView } from "@/components/manager/customers/CustomerProfileView";

export default async function ManagerCustomerDetailPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  return <CustomerProfileView customerId={customerId} />;
}
