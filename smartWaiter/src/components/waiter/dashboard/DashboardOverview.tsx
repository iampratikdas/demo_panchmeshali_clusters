"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Clock, MapPin, Sparkles } from "lucide-react";
import { QuickActions } from "@/components/waiter/dashboard/QuickActions";
import { OrderSummary } from "@/components/waiter/dashboard/OrderSummary";
import { RecentOrders } from "@/components/waiter/dashboard/RecentOrders";
import { TrendingFood } from "@/components/waiter/trending/TrendingFood";
import { SmartSuggestions } from "@/components/waiter/recommendations/SmartSuggestions";
import type { WaiterDashboardSnapshot } from "@/types/waiter";

interface DashboardOverviewProps {
  snapshot: WaiterDashboardSnapshot;
}

export function DashboardOverview({ snapshot }: DashboardOverviewProps) {
  const prefersReduced = useReducedMotion();
  const { restaurant, waiter, stats, recentOrders } = snapshot;

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-9"
    >
      {/* Shift Greeting Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--sw-border-gold)] bg-gradient-to-br from-[var(--sw-surface-elevated)] via-[var(--sw-surface)] to-[var(--sw-surface-muted)] p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-orange-500/30 bg-[var(--sw-accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-orange-500">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {waiter.shift.status} · Waiter Workspace
            </span>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[var(--sw-text)] sm:text-4xl">
              Good service, {waiter.name}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--sw-text-muted)]">
              {restaurant.name} ({restaurant.branch}) · Assigned to{" "}
              <span className="font-medium text-[var(--sw-text-secondary)]">
                {waiter.shift.assignedTables}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-4 py-2.5 text-xs">
              <Clock
                className="h-4 w-4 text-amber-orange-500"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-[var(--sw-text)]">
                  {waiter.shift.shiftName}
                </p>
                <p className="text-[var(--sw-text-muted)]">
                  {waiter.shift.timing}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-4 py-2.5 text-xs">
              <MapPin className="h-4 w-4 text-[var(--sw-gold)]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--sw-text)]">
                  {restaurant.branch} Branch
                </p>
                <p className="text-[var(--sw-text-muted)]">
                  {restaurant.floorZoneCount} Active Zones
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <QuickActions />

      <OrderSummary stats={stats} />

      <TrendingFood currencySymbol={restaurant.currencySymbol} />

      <SmartSuggestions
        combinations={snapshot.popularCombinations}
        frequentlyTogether={snapshot.frequentlyOrderedTogether}
        addons={snapshot.recommendedAddons}
        preferenceOptions={snapshot.preferenceOptions}
        currencySymbol={restaurant.currencySymbol}
      />

      <RecentOrders
        orders={recentOrders}
        currencySymbol={restaurant.currencySymbol}
      />
    </motion.div>
  );
}
