"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  IndianRupee,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  User,
} from "lucide-react";
import {
  ManagerEmptyState,
  ManagerPageHeader,
  ManagerStatCard,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import { getManagerService } from "@/lib/services/manager-service";
import type { CustomerProfile, ManagerOrder } from "@/types/manager";

export function CustomerProfileView({ customerId }: { customerId: string }) {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranch, selectedBranchId } = useBranch();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<ManagerOrder[]>([]);

  const loadCustomer = useCallback(async () => {
    if (!selectedBranchId) return;
    const res = await managerService.getCustomerById(
      selectedBranchId,
      customerId
    );
    if (res) {
      setCustomer(res.customer);
      setOrders(res.orders);
    }
  }, [customerId, managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadCustomer);
    return subscribeSharedStore(() => {
      void loadCustomer();
    });
  }, [loadCustomer]);

  if (!customer) {
    return (
      <div className="space-y-4">
        <Link
          href="/manager/customers"
          className="inline-flex items-center gap-2 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Customers
        </Link>
        <ManagerEmptyState
          icon={User}
          title="Customer not found"
          description="Unable to locate analytics for this customer ID."
        />
      </div>
    );
  }

  const { analytics } = customer;
  const maxFoodCount = Math.max(
    1,
    ...analytics.topOrderedFoods.map((f) => f.count)
  );
  const maxMonthSpend = Math.max(
    1,
    ...analytics.monthlySpendingTrend.map((m) => m.amountPaise)
  );

  return (
    <div className="space-y-6">
      <Link
        href="/manager/customers"
        className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>All Customers</span>
      </Link>

      <ManagerPageHeader
        eyebrow={`Customer ID: ${customer.id} · ${selectedBranch?.name ?? "Branch"}`}
        badge="Branch-Scoped Analytics"
        title={customer.name}
        subtitle={`Contact: ${customer.maskedPhone} · ${customer.emailMasked} · WhatsApp Marketing: ${
          customer.consent.whatsappOptIn === "opted-in"
            ? "Opted In"
            : "Opted Out"
        }`}
      />

      {/* Profile KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ManagerStatCard
          label="Total Visits"
          value={customer.totalVisits}
          subtext={analytics.visitFrequencyLabel}
          icon={Calendar}
          tone="orange"
        />
        <ManagerStatCard
          label="Total Orders"
          value={customer.totalOrders}
          subtext={`Last visit ${new Date(customer.lastVisitAt).toLocaleDateString("en-IN")}`}
          icon={ShoppingBag}
          tone="gold"
        />
        <ManagerStatCard
          label="Total Spending"
          value={formatCurrencyPaise(customer.totalSpendingPaise)}
          subtext="Cumulative lifetime spend"
          icon={IndianRupee}
          tone="emerald"
        />
        <ManagerStatCard
          label="Average Order Value"
          value={formatCurrencyPaise(customer.averageOrderValuePaise)}
          subtext="Per visit average"
          icon={TrendingUp}
          tone="neutral"
        />
      </div>

      {/* Favorite Foods & Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Most Frequently Ordered Foods
          </h2>
          <div className="mt-4 space-y-3">
            {analytics.topOrderedFoods.map((food) => (
              <div key={food.name}>
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--sw-text)]">{food.name}</span>
                  <span className="font-mono text-amber-orange-500">
                    {food.count} orders
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-orange-500 to-gold-400"
                    style={{ width: `${(food.count / maxFoodCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <h3 className="mt-6 text-sm font-semibold text-[var(--sw-text)]">
            Veg vs Non-Veg Preference
          </h3>
          <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
            <div
              className="bg-emerald-500"
              style={{ width: `${analytics.vegOrderPercentage}%` }}
              title={`Vegetarian: ${analytics.vegOrderPercentage}%`}
            />
            <div
              className="bg-amber-orange-500"
              style={{ width: `${analytics.nonVegOrderPercentage}%` }}
              title={`Non-Vegetarian: ${analytics.nonVegOrderPercentage}%`}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-[var(--sw-text-muted)]">
            <span>Vegetarian {analytics.vegOrderPercentage}%</span>
            <span>Non-Vegetarian {analytics.nonVegOrderPercentage}%</span>
          </div>
        </section>

        {/* Demo Insights */}
        <section className="rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-orange-500" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--sw-text)]">
                Customer Behavior Insights
              </h2>
            </div>
            <ManagerStatusBadge label="Demo Analytics" tone="gold" />
          </div>
          <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
            Pre-computed demo analytics summarizing historical ordering patterns.
          </p>

          <ul className="mt-4 space-y-2.5">
            {analytics.demoInsights.map((insight) => (
              <li
                key={insight}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--sw-text-secondary)] sm:text-sm"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-orange-500" />
                <span>{insight}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {customer.preferences.favoriteItems.map((fav) => (
              <span
                key={fav}
                className="rounded-lg border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-1 text-xs font-medium text-[var(--sw-gold)]"
              >
                ★ {fav}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Category Breakdown, Monthly Spend & Combinations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Top Ordered Categories
          </h2>
          <div className="mt-4 space-y-2.5">
            {analytics.categoryBreakdown.map((cat) => (
              <div
                key={cat.category}
                className="flex items-center justify-between rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 py-2 text-xs"
              >
                <span className="font-medium text-[var(--sw-text)]">
                  {cat.category}
                </span>
                <span className="font-mono font-bold text-amber-orange-500">
                  {cat.percentage}%
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Spending Over Recent Months
          </h2>
          <div className="mt-5 flex h-36 items-end justify-between gap-3">
            {analytics.monthlySpendingTrend.map((point) => {
              const heightPct = Math.max(
                14,
                Math.round((point.amountPaise / maxMonthSpend) * 100)
              );
              return (
                <div
                  key={point.month}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <span className="font-mono text-[10px] text-[var(--sw-text-muted)]">
                    {formatCurrencyPaise(point.amountPaise)}
                  </span>
                  <div className="flex h-24 w-full items-end rounded-lg bg-[var(--sw-surface-muted)] p-1">
                    <div
                      className="w-full rounded-md bg-gradient-to-t from-amber-orange-600 to-amber-orange-400"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[var(--sw-text)]">
                    {point.month}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Combinations &amp; Preference Evolution
          </h2>
          <div className="mt-3 space-y-2">
            {analytics.frequentCombinations.map((combo) => (
              <div
                key={combo.combination}
                className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 py-2 text-xs"
              >
                <p className="font-semibold text-[var(--sw-text)]">
                  {combo.combination}
                </p>
                <p className="text-[var(--sw-text-muted)]">
                  Ordered {combo.timesOrdered} times
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--sw-border)] pt-3">
            {analytics.preferenceTimeline.map((pt) => (
              <div key={pt.period} className="text-xs">
                <span className="font-semibold text-amber-orange-500">
                  {pt.period}:
                </span>{" "}
                <span className="text-[var(--sw-text-muted)]">{pt.focus}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Associated Orders */}
      {orders.length > 0 && (
        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Active &amp; Recent Orders ({orders.length})
          </h2>
          <div className="mt-3 space-y-2.5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-amber-orange-500">
                    {order.id}
                  </span>{" "}
                  · {order.tableNumber} · Waiter: {order.waiterName}
                  {order.discounts.length > 0 && (
                    <span className="ml-2 text-[var(--sw-gold)]">
                      (Discount applied:{" "}
                      {formatCurrencyPaise(order.discountAmountPaise)})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-[var(--sw-text)]">
                    {formatCurrencyPaise(order.totalPaise)}
                  </span>
                  <ManagerStatusBadge label={order.status} tone="gold" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
