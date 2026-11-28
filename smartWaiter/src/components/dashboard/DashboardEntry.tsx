"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChefHat, Loader2, LogOut, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RoleSelectionModal } from "@/components/auth/RoleSelectionModal";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { AmbientBackdrop } from "@/components/ui/MotionPrimitives";
import {
  clearStoredRole,
  getRoleOption,
  getRoleRoute,
  getStoredRole,
  setStoredRole,
} from "@/lib/auth/role-service";
import type { AppRole } from "@/types/role";

export function DashboardEntry() {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const [resolvedRole, setResolvedRole] = useState<AppRole | null | undefined>(
    undefined
  );

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;

    const checkRole = () => {
      if (!active) return;
      const stored = getStoredRole();
      if (
        stored === "waiter" ||
        stored === "manager" ||
        stored === "customer"
      ) {
        setResolvedRole(stored);
        router.replace(getRoleRoute(stored));
        return;
      }
      setResolvedRole(stored);
    };

    void Promise.resolve().then(checkRole);

    return () => {
      active = false;
    };
  }, [status, router]);

  const handleConfirmRole = (role: AppRole) => {
    setStoredRole(role);
    setResolvedRole(role);
    const option = getRoleOption(role);
    if (option.available) {
      router.push(option.defaultRoute);
    }
  };

  const handleResetRole = () => {
    clearStoredRole();
    setResolvedRole(null);
  };

  if (
    status !== "authenticated" ||
    resolvedRole === undefined ||
    resolvedRole === "waiter" ||
    resolvedRole === "manager" ||
    resolvedRole === "customer"
  ) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <AmbientBackdrop variant="dashboard" />
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] px-8 py-7 shadow-[var(--sw-shadow)]">
          <Loader2
            className="h-6 w-6 animate-spin text-amber-orange-500"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[var(--sw-text)]">
            {resolvedRole === "waiter"
              ? "Opening Waiter Dashboard..."
              : resolvedRole === "manager"
                ? "Opening Manager Portal..."
                : resolvedRole === "customer"
                  ? "Opening Customer Dining Experience..."
                  : "Verifying your shift session..."}
          </p>
        </div>
      </div>
    );
  }

  const roleOption = resolvedRole ? getRoleOption(resolvedRole) : null;

  return (
    <div className="relative flex min-h-dvh flex-col justify-between bg-[var(--sw-bg)] text-[var(--sw-text)]">
      <AmbientBackdrop variant="dashboard" />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-6 sm:px-8">
        <BrandLogo href="/dashboard" size="sm" showTagline />
        <Button variant="secondary" size="md" onClick={logout}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </Button>
      </header>

      <main className="mx-auto my-auto w-full max-w-xl px-5 py-10">
        {roleOption && !roleOption.available ? (
          <div className="rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-8 text-center shadow-[var(--sw-shadow)]">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]">
              <ChefHat className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-3xl font-semibold text-[var(--sw-text)]">
              {roleOption.title} Portal – Coming Soon
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--sw-text-muted)]">
              This role interface is reserved for upcoming development phases.
              Switch to the Waiter or Manager workspace to explore the active
              application.
            </p>
            <div className="mt-6 flex justify-center">
              <Button variant="primary" size="md" onClick={handleResetRole}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Choose Workspace Role</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center text-sm text-[var(--sw-text-muted)]">
            Select your workspace role to continue.
          </div>
        )}
      </main>

      <RoleSelectionModal
        isOpen={resolvedRole === null}
        userName={user?.name}
        onConfirmRole={handleConfirmRole}
      />

      <footer className="pb-6 text-center text-xs text-[var(--sw-text-muted)]">
        Smart Waiter · Role-Based Workspace Entry
      </footer>
    </div>
  );
}
