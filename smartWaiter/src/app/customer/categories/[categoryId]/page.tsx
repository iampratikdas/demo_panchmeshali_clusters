import { CustomerMenuExplorer } from "@/components/customer/menu/CustomerMenuExplorer";

export default async function CustomerCategoryPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;
  return (
    <CustomerMenuExplorer key={categoryId} initialCategorySlug={categoryId} />
  );
}
