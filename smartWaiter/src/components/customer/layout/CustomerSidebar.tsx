"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CalendarHeart,
  CreditCard,
  Flame,
  Home,
  MessageSquareWarning,
  ReceiptText,
  ShoppingBag,
  Star,
  TicketPercent,
  UserCircle2,
  UtensilsCrossed,
} from "lucide-react";
import { useCustomer } from "@/components/providers/CustomerProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: boolean;
  badgeType?: "cart" | "orders";
}

export const CUSTOMER_NAV_ITEMS: NavItem[] = [
  { href: "/customer", label: "Home", icon: Home },
  { href: "/customer/menu", label: "Food Menu", icon: UtensilsCrossed, matchPrefix: true },
  { href: "/customer/trending", label: "Trending", icon: Flame, matchPrefix: true },
  { href: "/customer/events", label: "Events & Fests", icon: CalendarHeart, matchPrefix: true },
  { href: "/customer/cart", label: "Cart", icon: ShoppingBag, matchPrefix: true, badgeType: "cart" },
  { href: "/customer/orders", label: "My Orders", icon: ReceiptText, matchPrefix: true, badgeType: "orders" },
  { href: "/customer/vouchers", label: "Vouchers", icon: TicketPercent, matchPrefix: true },
  { href: "/customer/payments", label: "Payments", icon: CreditCard, matchPrefix: true },
  { href: "/customer/reviews", label: "Reviews", icon: Star, matchPrefix: true },
  { href: "/customer/complaints", label: "Complaints", icon: MessageSquareWarning, matchPrefix: true },
  { href: "/customer/assistant", label: "AI Assistant", icon: Bot, matchPrefix: true },
  { href: "/customer/profile", label: "Profile", icon: UserCircle2, matchPrefix: true },
];

export function CustomerSidebar() {
  const pathname = usePathname();
  const { cartSummary, activeOrdersCount, selectedBranch, selectedRestaurant } =
    useCustomer();

  return (
    <aside
      aria-label="Customer Navigation"
      className="hidden w-64 shrink-0 flex-col border-r border-[var(--sw-border)] bg-[var(--sw-surface)] lg:flex"
    >
      <div className="border-b border-[var(--sw-border)] px-5 py-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-orange-500">
          Guest Dining Portal
        </p>
        <p className="mt-0.5 truncate font-serif text-base font-bold text-[var(--sw-text)]">
          {selectedRestaurant?.name ?? "The Urban Kitchen"}
        </p>
        <p className="truncate text-xs text-[var(--sw-text-muted)]">
          {selectedBranch?.name ?? "Select a branch"}
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {CUSTOMER_NAV_ITEMS.map((item) => {
          const isActive = item.matchPrefix
            ? pathname === item.href || pathname.startsWith(`${item.href}/`)
            : pathname === item.href;
          const Icon = item.icon;
          const badgeCount =
            item.badgeType === "cart"
              ? cartSummary.itemCount
              : item.badgeType === "orders"
                ? activeOrdersCount
                : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-amber-orange-500 text-charcoal-950 font-semibold shadow-sm"
                  : "text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text)]"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                    isActive
                      ? "bg-charcoal-950 text-cream-50"
                      : "bg-[var(--sw-accent-soft)] text-amber-orange-500"
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
