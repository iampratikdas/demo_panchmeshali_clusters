"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Moon,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RoleSelectionModal } from "@/components/auth/RoleSelectionModal";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { getRoleRoute, setStoredRole } from "@/lib/auth/role-service";
import type { AppRole } from "@/types/role";

export function CustomerHeader({
  onOpenMobileDrawer,
}: {
  onOpenMobileDrawer: () => void;
}) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, mounted, toggleTheme } = useTheme();
  const {
    selectedRestaurant,
    selectedBranch,
    openBranchModal,
    cartSummary,
    profile,
  } = useCustomer();

  const [roleModalOpen, setRoleModalOpen] = useState(false);

  const handleConfirmRole = (role: AppRole) => {
    setStoredRole(role);
    setRoleModalOpen(false);
    router.push(getRoleRoute(role));
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Left: Mobile Menu + Brand + Branch Picker */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              aria-label="Open customer navigation drawer"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/customer"
              className="hidden items-center gap-2 sm:flex"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-orange-500 font-serif text-base font-bold text-charcoal-950 shadow-sm">
                SW
              </span>
              <span className="hidden font-serif text-base font-bold text-[var(--sw-text)] xl:inline">
                Smart Waiter
              </span>
            </Link>

            <button
              type="button"
              onClick={openBranchModal}
              className="flex min-w-0 max-w-[230px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2.5 py-1.5 text-left transition-colors hover:border-amber-orange-500/60 sm:max-w-xs sm:px-3"
            >
              <MapPin
                className="h-4 w-4 shrink-0 text-amber-orange-500"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-[var(--sw-text)]">
                  {selectedRestaurant?.name ?? "Urban Kitchen"}
                </p>
                <p className="truncate text-[10px] text-[var(--sw-text-muted)]">
                  {selectedBranch?.name ?? "Choose Branch"}
                </p>
              </div>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 text-[var(--sw-text-muted)]"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Right: Cart + Theme + Role Switch + Profile/Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/customer/cart"
              aria-label="Open cart"
              className="relative flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2.5 text-xs font-semibold text-[var(--sw-text)] transition-colors hover:border-amber-orange-500/60 sm:px-3"
            >
              <ShoppingBag className="h-4 w-4 text-amber-orange-500" />
              <span className="hidden sm:inline">Cart</span>
              {cartSummary.itemCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-orange-500 px-1.5 font-mono text-[11px] font-bold text-charcoal-950">
                  {cartSummary.itemCount}
                </span>
              )}
            </Link>

            <Link
              href="/customer/assistant"
              aria-label="Open AI Food Assistant"
              className="hidden h-10 items-center gap-1.5 rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-3 text-xs font-semibold text-[var(--sw-gold)] transition-colors hover:border-amber-orange-500 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Guide</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text)] transition-colors hover:border-amber-orange-500/50"
            >
              {mounted && theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-amber-orange-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              title="Switch Role"
              className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-[var(--sw-text-secondary)] transition-colors hover:text-[var(--sw-text)] md:inline-flex"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Role</span>
            </button>

            <Link
              href="/customer/profile"
              className="hidden h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2.5 text-xs font-semibold text-[var(--sw-text)] sm:inline-flex"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-orange-500/20 font-bold text-amber-orange-500">
                {profile?.avatarInitials ?? "CU"}
              </span>
              <span className="max-w-[90px] truncate hidden md:inline">
                {profile?.name ?? user?.name ?? "Guest"}
              </span>
            </Link>

            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-muted)] transition-colors hover:border-rose-500/40 hover:text-rose-500"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <RoleSelectionModal
        isOpen={roleModalOpen}
        initialRole="customer"
        userName={user?.name}
        onConfirmRole={handleConfirmRole}
        onClose={() => setRoleModalOpen(false)}
      />
    </>
  );
}
