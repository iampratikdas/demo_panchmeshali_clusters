"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Armchair,
  Building2,
  CalendarRange,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MessageSquareShare,
  RefreshCw,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";

export const MANAGER_NAV_ITEMS = [
  {
    href: "/manager",
    label: "Dashboard",
    shortLabel: "Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/manager/tables",
    label: "Tables & Floor",
    shortLabel: "Tables",
    icon: Armchair,
  },
  {
    href: "/manager/food-menu",
    label: "Food Menu",
    shortLabel: "Menu",
    icon: UtensilsCrossed,
  },
  {
    href: "/manager/events",
    label: "Events & Festivals",
    shortLabel: "Events",
    icon: Sparkles,
  },
  {
    href: "/manager/waiter-assignments",
    label: "Waiter Assignments",
    shortLabel: "Shifts",
    icon: CalendarRange,
  },
  {
    href: "/manager/customers",
    label: "Customers",
    shortLabel: "Guests",
    icon: Users,
  },
  {
    href: "/manager/active-orders",
    label: "Active Orders",
    shortLabel: "Orders",
    icon: ClipboardList,
  },
  {
    href: "/manager/whatsapp",
    label: "WhatsApp Broadcast",
    shortLabel: "WhatsApp",
    icon: MessageSquareShare,
  },
  {
    href: "/manager/branches",
    label: "Branches",
    shortLabel: "Branches",
    icon: Building2,
  },
] as const;

interface ManagerSidebarProps {
  collapsed: boolean;
  onSwitchRole: () => void;
  onSignOut: () => void;
}

export function ManagerSidebar({
  collapsed,
  onSwitchRole,
  onSignOut,
}: ManagerSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Manager portal navigation"
      className={`hidden shrink-0 flex-col justify-between border-r border-[var(--sw-border)] bg-[var(--sw-surface)] transition-all duration-200 md:flex ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <div className="p-3">
        {!collapsed && (
          <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--sw-text-muted)]">
            Manager Portal
          </p>
        )}

        <nav className="space-y-1">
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
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-amber-orange-400 ${
                  collapsed ? "justify-center" : ""
                } ${
                  isActive
                    ? "border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500 shadow-sm"
                    : "border border-transparent text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-[var(--sw-border)] p-3">
        <button
          type="button"
          onClick={onSwitchRole}
          title={collapsed ? "Switch Role" : undefined}
          className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[var(--sw-text-muted)] transition-colors hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text)] cursor-pointer ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Switch Role</span>}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          title={collapsed ? "Sign Out" : undefined}
          className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-amber-orange-500 transition-colors hover:bg-[var(--sw-accent-soft)] cursor-pointer ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
