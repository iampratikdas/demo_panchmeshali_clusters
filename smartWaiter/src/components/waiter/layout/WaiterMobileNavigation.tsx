"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WAITER_NAV_ITEMS } from "@/components/waiter/layout/WaiterSidebar";

export function WaiterMobileNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile waiter navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--sw-border)] bg-[var(--sw-surface)]/95 px-2 py-1.5 backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {WAITER_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/waiter"
              ? pathname === "/waiter"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-amber-orange-400 ${
                isActive
                  ? "bg-[var(--sw-accent-soft)] text-amber-orange-500"
                  : "text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.shortLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
