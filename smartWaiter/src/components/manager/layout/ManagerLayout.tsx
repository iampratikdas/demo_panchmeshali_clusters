"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RoleSelectionModal } from "@/components/auth/RoleSelectionModal";
import { ManagerHeader } from "@/components/manager/layout/ManagerHeader";
import { ManagerMobileNav } from "@/components/manager/layout/ManagerMobileNav";
import { ManagerSidebar } from "@/components/manager/layout/ManagerSidebar";
import {
  BranchProvider,
  useBranch,
} from "@/components/manager/providers/BranchProvider";
import {
  getRoleRoute,
  getStoredRole,
  setStoredRole,
} from "@/lib/auth/role-service";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import { getManagerService } from "@/lib/services/manager-service";
import type {
  ManagerDashboardSnapshot,
  ManagerNotification,
} from "@/types/manager";
import type { AppRole } from "@/types/role";

function ManagerShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const {
    branches,
    selectedBranch,
    selectedBranchId,
    isInitialized: branchReady,
    isSwitchingBranch,
    switchBranch,
    refreshBranches,
  } = useBranch();
  const managerService = useMemo(() => getManagerService(), []);

  const [roleAuthorized, setRoleAuthorized] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<ManagerDashboardSnapshot | null>(
    null
  );
  const [notifications, setNotifications] = useState<ManagerNotification[]>([]);

  const loadHeaderContext = useCallback(async () => {
    if (!selectedBranchId) return;
    const data = await managerService.getDashboardSnapshot(selectedBranchId);
    setSnapshot(data);
    setNotifications(data.notifications);
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;

    const verifyRole = async () => {
      const storedRole = getStoredRole();
      if (storedRole === "waiter") {
        router.replace("/waiter");
        return;
      }
      if (storedRole === "customer") {
        router.replace("/customer");
        return;
      }
      if (storedRole !== "manager") {
        router.replace("/dashboard");
        return;
      }

      if (!active) return;
      setRoleAuthorized(true);
    };

    void verifyRole();

    return () => {
      active = false;
    };
  }, [status, router]);

  useEffect(() => {
    if (!roleAuthorized || !branchReady || !selectedBranchId) return;
    void Promise.resolve().then(loadHeaderContext);

    const unsubscribe = subscribeSharedStore(() => {
      void loadHeaderContext();
    });
    return unsubscribe;
  }, [roleAuthorized, branchReady, selectedBranchId, loadHeaderContext]);

  const handleConfirmRole = useCallback(
    (role: AppRole) => {
      setStoredRole(role);
      setRoleModalOpen(false);
      router.push(getRoleRoute(role));
    },
    [router]
  );

  const handleResetDemoData = useCallback(async () => {
    await managerService.resetDemoState();
    await refreshBranches();
    await loadHeaderContext();
  }, [managerService, refreshBranches, loadHeaderContext]);

  if (
    status !== "authenticated" ||
    !roleAuthorized ||
    !branchReady ||
    !selectedBranch ||
    !snapshot
  ) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--sw-bg)] px-6 text-center text-[var(--sw-text)]">
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] px-8 py-7 shadow-[var(--sw-shadow)]">
          <Loader2
            className="h-6 w-6 animate-spin text-amber-orange-500"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[var(--sw-text)]">
            Opening Manager Operations Portal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--sw-bg)] text-[var(--sw-text)] transition-colors duration-200">
      <ManagerHeader
        restaurant={snapshot.restaurant}
        manager={snapshot.manager}
        branches={branches}
        selectedBranch={selectedBranch}
        notifications={notifications}
        onSwitchBranch={switchBranch}
        onMarkNotificationRead={(id) =>
          setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
          )
        }
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        onSwitchRole={() => setRoleModalOpen(true)}
        onResetDemoData={handleResetDemoData}
        onSignOut={logout}
      />

      <div className="flex min-h-[calc(100dvh-4rem)]">
        <ManagerSidebar
          collapsed={sidebarCollapsed}
          onSwitchRole={() => setRoleModalOpen(true)}
          onSignOut={logout}
        />

        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-6 md:pb-10 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {isSwitchingBranch ? (
              <div className="flex min-h-[55dvh] flex-col items-center justify-center gap-3 rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-10">
                <Loader2
                  className="h-6 w-6 animate-spin text-amber-orange-500"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-[var(--sw-text)]">
                  Loading {selectedBranch.name} branch workspace...
                </p>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <ManagerMobileNav
        drawerOpen={mobileDrawerOpen}
        onCloseDrawer={() => setMobileDrawerOpen(false)}
        onSwitchRole={() => setRoleModalOpen(true)}
        onSignOut={logout}
      />

      <RoleSelectionModal
        isOpen={roleModalOpen}
        initialRole="manager"
        userName={user?.name ?? snapshot.manager.name}
        onConfirmRole={handleConfirmRole}
        onClose={() => setRoleModalOpen(false)}
      />
    </div>
  );
}

export function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <BranchProvider>
      <ManagerShell>{children}</ManagerShell>
    </BranchProvider>
  );
}
