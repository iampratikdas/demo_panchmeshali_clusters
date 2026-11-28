"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Armchair,
  CalendarRange,
  ClipboardList,
  IndianRupee,
  Loader2,
  MessageSquareShare,
  Sparkles,
  UserCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  ManagerPageHeader,
  ManagerStatCard,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { DiningCustomersWidget } from "@/components/manager/dashboard/DiningCustomersWidget";
import { RecentActivitiesWidget } from "@/components/manager/dashboard/RecentActivitiesWidget";
import { RecentOrdersWidget } from "@/components/manager/dashboard/RecentOrdersWidget";
import { TrendingMenuWidget } from "@/components/manager/dashboard/TrendingMenuWidget";
import { UpcomingEventsWidget } from "@/components/manager/dashboard/UpcomingEventsWidget";
import { WaiterOverviewWidget } from "@/components/manager/dashboard/WaiterOverviewWidget";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import { getManagerService } from "@/lib/services/manager-service";
import type { ManagerDashboardSnapshot } from "@/types/manager";

export function ManagerDashboardOverview() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [snapshot, setSnapshot] = useState<ManagerDashboardSnapshot | null>(
    null
  );

  const loadDashboard = useCallback(async () => {
    if (!selectedBranchId) return;
    const data = await managerService.getDashboardSnapshot(selectedBranchId);
    setSnapshot(data);
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadDashboard);
    return subscribeSharedStore(() => {
      void loadDashboard();
    });
  }, [loadDashboard]);

  if (!snapshot) {
    return (
      <div className="flex min-h-[50dvh] items-center justify-center">
        <Loader2
          className="h-6 w-6 animate-spin text-amber-orange-500"
          aria-hidden="true"
        />
      </div>
    );
  }

  const { restaurant, stats } = snapshot;

  return (
    <div className="space-y-7">
      <ManagerPageHeader
        eyebrow={`${restaurant.name} · ${restaurant.branch}`}
        badge="Operations Overview"
        title="Restaurant Command Center"
        subtitle="Monitor live dining tables, floor staffing, menu availability, active festivals, and daily sales."
        actions={
          <>
            <Link
              href="/manager/food-menu"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text)] hover:border-amber-orange-500"
            >
              <UtensilsCrossed className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
              <span>Manage Menu</span>
            </Link>
            <Link
              href="/manager/whatsapp"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-orange-500 to-amber-orange-600 px-3.5 py-2 text-xs font-semibold text-cream-50 shadow-sm"
            >
              <MessageSquareShare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>WhatsApp Broadcast</span>
            </Link>
          </>
        }
      />

      {/* 6 Required Statistics Cards */}
      <section aria-label="Manager dashboard statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ManagerStatCard
            label="Total Customers Today"
            value={stats.totalCustomersToday}
            subtext={`${snapshot.diningSessions.length} tables currently dining`}
            icon={Users}
            tone="orange"
          />
          <ManagerStatCard
            label="Active Orders"
            value={stats.activeOrders}
            subtext="Pending, Preparing & Ready tickets"
            icon={ClipboardList}
            tone="gold"
          />
          <ManagerStatCard
            label="Available Food Items"
            value={stats.availableFoodItems}
            subtext="Orderable across Waiter terminals"
            icon={UtensilsCrossed}
            tone="emerald"
          />
          <ManagerStatCard
            label="Currently Active Waiters"
            value={stats.currentlyActiveWaiters}
            subtext={`${snapshot.todayAssignments.length} active shifts scheduled`}
            icon={UserCheck}
            tone="neutral"
          />
          <ManagerStatCard
            label="Ongoing Events"
            value={stats.ongoingEvents}
            subtext="Live food festivals & specials"
            icon={Sparkles}
            tone="gold"
          />
          <ManagerStatCard
            label="Total Sales Today (Demo)"
            value={formatCurrencyPaise(
              stats.totalSalesTodayPaise,
              restaurant.currencySymbol
            )}
            subtext="Net after active discounts & 5% GST"
            icon={IndianRupee}
            tone="orange"
          />
        </div>
      </section>

      {/* Primary Operational Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <DiningCustomersWidget
          sessions={snapshot.diningSessions}
          currencySymbol={restaurant.currencySymbol}
        />
        <RecentOrdersWidget
          orders={snapshot.recentOrders}
          currencySymbol={restaurant.currencySymbol}
        />
        <TrendingMenuWidget
          items={snapshot.trendingItems}
          currencySymbol={restaurant.currencySymbol}
        />
        <UpcomingEventsWidget events={snapshot.upcomingAndActiveEvents} />
        <WaiterOverviewWidget
          waiters={snapshot.waiters}
          assignments={snapshot.todayAssignments}
        />
        <RecentActivitiesWidget activities={snapshot.recentActivities} />
      </div>

      {/* Quick Module Bar */}
      <section className="rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-orange-500">
              Shift &amp; Operations Shortcuts
            </p>
            <p className="mt-0.5 text-sm text-[var(--sw-text-muted)]">
              Jump directly to shift scheduling, active order discounts, or
              festival menus.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/manager/tables"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)]"
            >
              <Armchair className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              Tables ({stats.availableTablesCount}/{stats.totalTablesCount} free)
            </Link>
            <Link
              href="/manager/waiter-assignments"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)]"
            >
              <CalendarRange className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
              Waiter Shifts
            </Link>
            <Link
              href="/manager/events"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--sw-gold)]" aria-hidden="true" />
              Events &amp; Festivals
            </Link>
            <Link
              href="/manager/active-orders"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)]"
            >
              <ClipboardList className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
              Active Orders &amp; Discounts
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
