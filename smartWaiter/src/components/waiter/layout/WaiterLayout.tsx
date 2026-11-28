"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RoleSelectionModal } from "@/components/auth/RoleSelectionModal";
import { WaiterHeader } from "@/components/waiter/layout/WaiterHeader";
import { WaiterMobileNavigation } from "@/components/waiter/layout/WaiterMobileNavigation";
import { WaiterSidebar } from "@/components/waiter/layout/WaiterSidebar";
import {
  getRoleRoute,
  getStoredRole,
  setStoredRole,
} from "@/lib/auth/role-service";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import { getWaiterService } from "@/lib/services/waiter-service";
import type { AppRole } from "@/types/role";
import type {
  WaiterDashboardSnapshot,
  WaiterNotification,
} from "@/types/waiter";

interface WaiterLayoutProps {
  children:
    | React.ReactNode
    | ((context: {
        snapshot: WaiterDashboardSnapshot;
      }) => React.ReactNode);
}

export function WaiterLayout({ children }: WaiterLayoutProps) {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const waiterService = useMemo(() => getWaiterService(), []);

  const [roleChecked, setRoleChecked] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<WaiterDashboardSnapshot | null>(
    null
  );
  const [notifications, setNotifications] = useState<WaiterNotification[]>([]);

  const loadSnapshot = useCallback(async () => {
    const data = await waiterService.getDashboardSnapshot();
    setSnapshot(data);
    setNotifications((prev) =>
      prev.length > 0 ? prev : data.notifications
    );
  }, [waiterService]);

  // Enforce waiter role & cross-role shared store updates
  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;

    const verifyRoleAndLoad = async () => {
      const storedRole = getStoredRole();
      if (storedRole === "manager") {
        router.replace("/manager");
        return;
      }
      if (storedRole === "customer") {
        router.replace("/customer");
        return;
      }
      if (!storedRole || storedRole !== "waiter") {
        router.replace("/dashboard");
        return;
      }

      if (!active) return;
      setRoleChecked(true);
      await loadSnapshot();
    };

    void verifyRoleAndLoad();

    const unsubscribe = subscribeSharedStore(() => {
      void loadSnapshot();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [status, router, loadSnapshot]);

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  }, []);

  const handleConfirmRole = useCallback(
    (role: AppRole) => {
      setStoredRole(role);
      setRoleModalOpen(false);
      router.push(getRoleRoute(role));
    },
    [router]
  );

  if (status !== "authenticated" || !roleChecked || !snapshot) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--sw-bg)] px-6 text-center text-[var(--sw-text)]">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] px-8 py-7 shadow-[var(--sw-shadow)]">
          <Loader2
            className="h-6 w-6 animate-spin text-amber-orange-500"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[var(--sw-text)]">
            Preparing Smart Waiter workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--sw-bg)] text-[var(--sw-text)] transition-colors duration-200">
      <WaiterHeader
        restaurant={snapshot.restaurant}
        waiter={snapshot.waiter}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onSwitchRole={() => setRoleModalOpen(true)}
        onSignOut={logout}
      />

      <div className="flex min-h-[calc(100dvh-4rem)]">
        <WaiterSidebar
          collapsed={sidebarCollapsed}
          onSwitchRole={() => setRoleModalOpen(true)}
          onSignOut={logout}
        />

        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-6 md:pb-10 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {typeof children === "function" ? children({ snapshot }) : children}
          </div>
        </main>
      </div>

      <WaiterMobileNavigation />

      <RoleSelectionModal
        isOpen={roleModalOpen}
        initialRole="waiter"
        userName={user?.name ?? snapshot.waiter.name}
        onConfirmRole={handleConfirmRole}
        onClose={() => setRoleModalOpen(false)}
      />
    </div>
  );
}
