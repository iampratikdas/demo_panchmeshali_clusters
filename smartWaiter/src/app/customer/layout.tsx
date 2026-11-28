import React from "react";
import { CustomerLayout } from "@/components/customer/layout/CustomerLayout";

export default function CustomerRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CustomerLayout>{children}</CustomerLayout>;
}
