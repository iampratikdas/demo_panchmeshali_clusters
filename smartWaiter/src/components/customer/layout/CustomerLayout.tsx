"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { FloatingAssistantWidget } from "@/components/customer/ai-assistant/FloatingAssistantWidget";
import { CustomerHeader } from "@/components/customer/layout/CustomerHeader";
import { CustomerMobileNav } from "@/components/customer/layout/CustomerMobileNav";
import { CustomerSidebar } from "@/components/customer/layout/CustomerSidebar";
import { RestaurantBranchModal } from "@/components/customer/restaurant-selector/RestaurantBranchModal";
import { CustomerProvider } from "@/components/providers/CustomerProvider";
import { getRoleRoute, getStoredRole } from "@/lib/auth/role-service";

export function CustomerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { status } = useAuth();
  const [roleChecked, setRoleChecked] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (status === "initializing") return;
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }

    const storedRole = getStoredRole();
    if (!storedRole) {
      router.replace("/dashboard");
      return;
    }

    if (storedRole !== "customer") {
      router.replace(getRoleRoute(storedRole));
      return;
    }

    const id = window.setTimeout(() => setRoleChecked(true), 0);
    return () => window.clearTimeout(id);
  }, [router, status]);

  if (status !== "authenticated" || !roleChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--sw-bg)] text-[var(--sw-text)]">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-5 py-4 shadow-md">
          <Loader2 className="h-5 w-5 animate-spin text-amber-orange-500" />
          <span className="text-sm font-medium">
            Loading Customer Dining Portal...
          </span>
        </div>
      </div>
    );
  }

  return (
    <CustomerProvider>
      <div className="flex min-h-screen flex-col bg-[var(--sw-bg)] text-[var(--sw-text)]">
        <CustomerHeader
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        />

        <div className="flex flex-1">
          <CustomerSidebar />

          <main className="min-w-0 flex-1 pb-24 lg:pb-10">
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>

        <CustomerMobileNav
          drawerOpen={mobileDrawerOpen}
          onCloseDrawer={() => setMobileDrawerOpen(false)}
        />
        <RestaurantBranchModal />
        <FloatingAssistantWidget />
      </div>
    </CustomerProvider>
  );
}
