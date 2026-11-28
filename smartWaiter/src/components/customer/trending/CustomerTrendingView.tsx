"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Flame, Layers, Star } from "lucide-react";
import {
  CustomerFoodCard,
  CustomerLoadingGrid,
  CustomerPageHeader,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { INITIAL_CUSTOMER_COMBINATIONS } from "@/lib/mock/customer-data";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerFoodItem } from "@/types/customer";
import type { TrendingPeriod } from "@/types/waiter";

export function CustomerTrendingView() {
  const service = useMemo(() => getCustomerService(), []);
  const { selectedBranchId, selectedBranch, refreshCustomerData } =
    useCustomer();

  const [period, setPeriod] = useState<TrendingPeriod>("today");
  const [items, setItems] = useState<CustomerFoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const list = await service.getTrendingDishes(selectedBranchId, period);
        if (active) setItems(list);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [period, selectedBranchId, service]);

  const topRated = useMemo(
    () => [...items].sort((a, b) => b.rating - a.rating).slice(0, 3),
    [items]
  );

  const mostReviewed = useMemo(
    () => [...items].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 3),
    [items]
  );

  const handleQuickAdd = async (item: CustomerFoodItem) => {
    setAddingId(item.id);
    try {
      await service.addToCart({
        branchId: selectedBranchId,
        foodItemId: item.id,
        quantity: 1,
      });
      await refreshCustomerData();
      setFeedback(`Added "${item.name}" to your cart.`);
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <CustomerPageHeader
        eyebrow={selectedBranch?.name ?? "Trending"}
        title="Trending & Popular Dishes"
        description="Live rankings across today, this week, and this month, plus top-rated and guest-favorite pairings."
        actions={
          <div className="inline-flex rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-1">
            {(["today", "week", "month"] as TrendingPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  period === p
                    ? "bg-amber-orange-500 text-charcoal-950"
                    : "text-[var(--sw-text-secondary)]"
                }`}
              >
                {p === "today" ? "Today" : p === "week" ? "This Week" : "This Month"}
              </button>
            ))}
          </div>
        }
      />

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-500">
          <span>{feedback}</span>
          <Link href="/customer/cart" className="font-bold underline">
            Open Cart &rarr;
          </Link>
        </div>
      )}

      {/* Most Ordered Leaderboard */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-amber-orange-500" />
          <h2 className="font-serif text-xl font-bold text-[var(--sw-text)]">
            Most Ordered ({period === "today" ? "Today" : period === "week" ? "This Week" : "This Month"})
          </h2>
        </div>

        {loading ? (
          <CustomerLoadingGrid count={3} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item, index) => {
              const count =
                period === "today"
                  ? item.ordersToday
                  : period === "week"
                    ? item.ordersWeek
                    : item.ordersMonth;
              return (
                <CustomerFoodCard
                  key={item.id}
                  item={item}
                  currencySymbol="₹"
                  badgeLabel={`#${index + 1} · ${count} orders`}
                  onQuickAdd={(target) => void handleQuickAdd(target)}
                  addingId={addingId}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Top Rated & Most Reviewed */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-[var(--sw-text)]">
            <Award className="h-5 w-5 text-amber-400" />
            Highest Rated Dishes
          </h2>
          <div className="space-y-2.5">
            {topRated.map((item) => (
              <Link
                key={item.id}
                href={`/customer/menu/${item.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 hover:border-amber-orange-500/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--sw-text)]">
                    {item.name}
                  </p>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    {item.category}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400" />
                    {item.rating.toFixed(1)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-[var(--sw-text)]">
            <Layers className="h-5 w-5 text-amber-orange-500" />
            Most Reviewed &amp; Combos
          </h2>
          <div className="space-y-2.5">
            {mostReviewed.map((item) => (
              <Link
                key={item.id}
                href={`/customer/menu/${item.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 hover:border-amber-orange-500/50"
              >
                <span className="truncate text-sm font-bold text-[var(--sw-text)]">
                  {item.name}
                </span>
                <CustomerStatusBadge
                  label={`${item.reviewCount} reviews`}
                  tone="gold"
                />
              </Link>
            ))}
          </div>

          <div className="border-t border-[var(--sw-border)] pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--sw-text-muted)]">
              Popular Meal Combinations
            </p>
            <div className="space-y-2">
              {INITIAL_CUSTOMER_COMBINATIONS.map((combo) => (
                <div
                  key={combo.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-[var(--sw-text)]">
                    {combo.name}
                  </span>
                  <span className="font-mono font-bold text-amber-orange-500">
                    {formatCurrencyPaise(combo.combinedPricePaise)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
