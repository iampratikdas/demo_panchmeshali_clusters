"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChefHat,
  ClipboardList,
  ClipboardPlus,
} from "lucide-react";
import { SectionHeader } from "@/components/waiter/common/SectionHeader";

const QUICK_ACTION_ITEMS = [
  {
    href: "/waiter/orders/new",
    title: "New Order",
    description: "Start taking a new customer order with smart pairings.",
    icon: ClipboardPlus,
    accent: "primary" as const,
    meta: "Tableside Intake",
  },
  {
    href: "/waiter/orders/active",
    title: "Active Orders",
    description: "View orders currently being processed in the kitchen.",
    icon: ClipboardList,
    accent: "gold" as const,
    meta: "Live Floor Sync",
  },
  {
    href: "/waiter/specials",
    title: "Today's Specials",
    description: "Discover today's special dishes, chef notes, and offers.",
    icon: ChefHat,
    accent: "neutral" as const,
    meta: "Curated Menu",
  },
];

export function QuickActions() {
  const prefersReduced = useReducedMotion();

  return (
    <section aria-labelledby="quick-actions-heading" className="space-y-4">
      <SectionHeader
        eyebrow="Floor Shortcuts"
        title="Quick Actions"
        subtitle="Jump directly into table ordering, active ticket tracking, or daily chef highlights."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_ACTION_ITEMS.map((item) => {
          const Icon = item.icon;
          const isPrimary = item.accent === "primary";

          return (
            <motion.div
              key={item.href}
              whileHover={prefersReduced ? undefined : { y: -3 }}
              whileTap={prefersReduced ? undefined : { scale: 0.99 }}
              transition={{ type: "spring", stiffness: 360, damping: 26 }}
            >
              <Link
                href={item.href}
                className={`group flex h-full flex-col justify-between rounded-2xl border p-5 transition-all focus-visible:outline-2 focus-visible:outline-amber-orange-400 ${
                  isPrimary
                    ? "border-amber-orange-500/40 bg-gradient-to-br from-amber-orange-500/18 via-[var(--sw-surface-elevated)] to-[var(--sw-surface-elevated)] hover:border-amber-orange-500 shadow-sm"
                    : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] hover:border-[var(--sw-border-gold)] shadow-sm"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                      isPrimary
                        ? "border-amber-orange-400/40 bg-amber-orange-500 text-cream-50"
                        : item.accent === "gold"
                          ? "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]"
                          : "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-amber-orange-500"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                    {item.meta}
                    <ArrowUpRight
                      className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                <div className="mt-5">
                  <h3 className="text-base font-semibold text-[var(--sw-text)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--sw-text-muted)] sm:text-sm">
                    {item.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
