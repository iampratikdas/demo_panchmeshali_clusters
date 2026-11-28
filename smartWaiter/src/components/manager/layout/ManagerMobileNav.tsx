"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, RefreshCw, X } from "lucide-react";
import { MANAGER_NAV_ITEMS } from "@/components/manager/layout/ManagerSidebar";

interface ManagerMobileNavProps {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
}

const MOBILE_BOTTOM_ITEMS = MANAGER_NAV_ITEMS.slice(0, 4);

export function ManagerMobileNav({
  drawerOpen,
  onCloseDrawer,
  onSwitchRole,
  onSignOut,
}: ManagerMobileNavProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!drawerOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseDrawer();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      {/* Slide-out Mobile Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Manager navigation drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseDrawer}
              className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-[var(--sw-border-gold)] bg-[var(--sw-surface)] p-4"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[var(--sw-border)] pb-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-orange-500">
                    Manager Portal
                  </span>
                  <button
                    type="button"
                    onClick={onCloseDrawer}
                    aria-label="Close drawer"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <nav className="mt-4 space-y-1">
                  {MANAGER_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/manager"
                        ? pathname === "/manager"
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onCloseDrawer}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                          isActive
                            ? "border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500"
                            : "text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="space-y-1.5 border-t border-[var(--sw-border)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    onSwitchRole();
                  }}
                  className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Switch Workspace Role</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    onSignOut();
                  }}
                  className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-amber-orange-500 hover:bg-[var(--sw-accent-soft)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile manager quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--sw-border)] bg-[var(--sw-surface)]/95 px-2 py-1.5 backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/manager"
                ? pathname === "/manager"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--sw-accent-soft)] text-amber-orange-500"
                    : "text-[var(--sw-text-muted)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
