import { CustomerFoodDetail } from "@/components/customer/menu/CustomerFoodDetail";

export default async function CustomerFoodDetailPage({
  params,
}: {
  params: Promise<{ foodId: string }>;
}) {
  const { foodId } = await params;
  return <CustomerFoodDetail foodId={foodId} />;
}
