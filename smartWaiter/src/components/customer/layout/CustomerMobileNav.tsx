"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Flame,
  Home,
  ReceiptText,
  RefreshCw,
  UserCircle2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { CUSTOMER_NAV_ITEMS } from "@/components/customer/layout/CustomerSidebar";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { setStoredRole } from "@/lib/auth/role-service";

const MOBILE_BOTTOM_TABS = [
  { href: "/customer", label: "Home", icon: Home },
  { href: "/customer/menu", label: "Menu", icon: UtensilsCrossed, matchPrefix: true },
  { href: "/customer/trending", label: "Trending", icon: Flame, matchPrefix: true },
  { href: "/customer/orders", label: "Orders", icon: ReceiptText, matchPrefix: true },
  { href: "/customer/profile", label: "Profile", icon: UserCircle2, matchPrefix: true },
];

export function CustomerMobileNav({
  drawerOpen,
  onCloseDrawer,
}: {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { cartSummary, activeOrdersCount, openBranchModal } = useCustomer();

  const handleSwitchRoleToWaiterOrChoose = () => {
    setStoredRole("waiter");
    onCloseDrawer();
    router.push("/dashboard");
  };

  return (
    <>
      {/* Bottom Tab Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--sw-border)] bg-[var(--sw-surface)]/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.matchPrefix
              ? pathname === tab.href || pathname.startsWith(`${tab.href}/`)
              : pathname === tab.href;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? "text-amber-orange-500"
                    : "text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.href === "/customer/orders" && activeOrdersCount > 0 && (
                  <span className="absolute right-4 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-orange-500 px-1 font-mono text-[9px] font-bold text-charcoal-950">
                    {activeOrdersCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Full Mobile Slide-over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Customer Navigation Drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseDrawer}
              className="fixed inset-0 bg-charcoal-950/70 backdrop-blur-xs"
            />

            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--sw-border)] bg-[var(--sw-surface)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--sw-border)] px-4 py-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-orange-500">
                    Smart Waiter
                  </p>
                  <p className="font-serif text-base font-bold text-[var(--sw-text)]">
                    Guest Portal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close navigation drawer"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-1 overflow-y-auto p-3">
                {CUSTOMER_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.matchPrefix
                    ? pathname === item.href ||
                      pathname.startsWith(`${item.href}/`)
                    : pathname === item.href;
                  const badge =
                    item.badgeType === "cart"
                      ? cartSummary.itemCount
                      : item.badgeType === "orders"
                        ? activeOrdersCount
                        : 0;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onCloseDrawer}
                      className={`flex min-h-10 items-center justify-between rounded-xl px-3 py-2 text-sm font-medium ${
                        active
                          ? "bg-amber-orange-500 font-semibold text-charcoal-950"
                          : "text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {badge > 0 && (
                        <span className="rounded-full bg-charcoal-950/15 px-2 py-0.5 font-mono text-xs font-bold">
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              <div className="space-y-2 border-t border-[var(--sw-border)] p-3">
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    openBranchModal();
                  }}
                  className="flex min-h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-xs font-semibold text-[var(--sw-text)]"
                >
                  Switch Restaurant / Branch
                </button>
                <button
                  type="button"
                  onClick={handleSwitchRoleToWaiterOrChoose}
                  className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-xs font-semibold text-[var(--sw-gold)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Change Application Role</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
