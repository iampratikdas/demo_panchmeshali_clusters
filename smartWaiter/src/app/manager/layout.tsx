import type { Metadata } from "next";
import { ManagerLayout } from "@/components/manager/layout/ManagerLayout";

export const metadata: Metadata = {
  title: "Manager Portal — Smart Waiter",
  description:
    "Restaurant operations console for menu, festivals, shifts, customers, orders, and WhatsApp broadcasts.",
};

export default function ManagerRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ManagerLayout>{children}</ManagerLayout>;
}
