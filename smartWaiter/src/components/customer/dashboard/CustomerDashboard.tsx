"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarHeart,
  Check,
  Clock,
  Flame,
  MapPin,
  ReceiptText,
  Sparkles,
  TicketPercent,
  Utensils,
} from "lucide-react";
import {
  CustomerEmptyState,
  CustomerFoodCard,
  CustomerLoadingGrid,
  CustomerSectionHeading,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerDashboardData, CustomerFoodItem } from "@/types/customer";

export function CustomerDashboard() {
  const service = useMemo(() => getCustomerService(), []);
  const {
    selectedBranchId,
    openBranchModal,
    refreshCustomerData,
    applyVoucherCode,
    appliedVoucherCode,
    selectedBranch,
    selectedRestaurant,
  } = useCustomer();

  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const next = await service.getDashboardData(selectedBranchId);
        if (active) setData(next);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedBranchId, service]);

  const handleQuickAdd = async (item: CustomerFoodItem) => {
    setAddingId(item.id);
    try {
      await service.addToCart({
        branchId: selectedBranchId,
        foodItemId: item.id,
        eventId: item.eventId,
        quantity: 1,
      });
      await refreshCustomerData();
      setFeedback(`Added "${item.name}" to your cart.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Could not add dish to cart."
      );
    } finally {
      setAddingId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-8">
        <div className="h-56 animate-pulse rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
        <CustomerLoadingGrid count={4} />
      </div>
    );
  }

  if (!data) {
    return (
      <CustomerEmptyState
        icon={Utensils}
        title="Branch data unavailable"
        description="Please pick an active restaurant branch to explore its menu."
        action={
          <button
            type="button"
            onClick={openBranchModal}
            className="cursor-pointer rounded-xl bg-amber-orange-500 px-4 py-2 text-sm font-semibold text-charcoal-950"
          >
            Select Branch
          </button>
        }
      />
    );
  }

  const currency = "₹";

  return (
    <div className="space-y-10">
      {feedback && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-500">
          <span className="font-medium">{feedback}</span>
          <div className="flex items-center gap-3">
            <Link href="/customer/cart" className="font-bold underline">
              Go to Cart &rarr;
            </Link>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer text-xs opacity-75 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 1. Hero Restaurant Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--sw-border-gold)] bg-charcoal-950 text-cream-50 shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-dish.jpg"
          alt={selectedRestaurant?.name ?? data.restaurant.name}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative z-10 flex flex-col gap-5 bg-gradient-to-r from-charcoal-950/95 via-charcoal-950/85 to-charcoal-950/55 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-orange-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-charcoal-950">
                <Sparkles className="h-3 w-3" />
                {selectedRestaurant?.cuisine ?? data.restaurant.cuisine}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold">
                <Clock className="h-3 w-3 text-amber-400" />
                {selectedBranch?.openHours ?? data.branch.openHours}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              {selectedRestaurant?.name ?? data.restaurant.name} &mdash;{" "}
              <span className="text-amber-orange-400">
                {selectedBranch?.name ?? data.branch.name}
              </span>
            </h1>

            <p className="mt-2 flex items-center gap-1.5 text-sm text-cream-100/80">
              <MapPin className="h-4 w-4 shrink-0 text-amber-orange-400" />
              <span>{selectedBranch?.address ?? data.branch.address}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={openBranchModal}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-orange-400" />
              Switch Branch
            </button>
            <Link
              href="/customer/menu"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-orange-500 px-4 text-xs font-bold text-charcoal-950 transition-colors hover:bg-amber-orange-400"
            >
              <span>Browse Full Menu</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Categories */}
      <section className="space-y-4">
        <CustomerSectionHeading
          title="Explore by Category"
          subtitle={`Currently available at ${data.branch.name}`}
          href="/customer/menu"
          linkLabel="Full Menu"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {data.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/customer/categories/${cat.slug}`}
              className="group overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] transition-all hover:border-amber-orange-500/50"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--sw-surface-muted)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cat.coverImage}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                <span className="absolute bottom-2 left-2.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {cat.itemCount} items
                </span>
              </div>
              <p className="truncate px-3 py-2.5 text-xs font-bold text-[var(--sw-text)]">
                {cat.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Recommended for You */}
      <section className="space-y-4">
        <CustomerSectionHeading
          title="Recommended for You"
          subtitle="Tailored to your dietary preferences & top branch ratings"
          href="/customer/menu"
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.recommendedItems.map((item) => (
            <CustomerFoodCard
              key={item.id}
              item={item}
              currencySymbol={currency}
              badgeLabel="Chef Pick"
              onQuickAdd={(target) => void handleQuickAdd(target)}
              addingId={addingId}
            />
          ))}
        </div>
      </section>

      {/* 4. Trending Dishes */}
      <section className="space-y-4">
        <CustomerSectionHeading
          title="Trending Today"
          subtitle="Most ordered right now in this kitchen"
          href="/customer/trending"
          linkLabel="Trending Leaderboard"
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.trendingToday.map((item) => (
            <CustomerFoodCard
              key={item.id}
              item={item}
              currencySymbol={currency}
              badgeLabel={`${item.ordersToday} ordered`}
              onQuickAdd={(target) => void handleQuickAdd(target)}
              addingId={addingId}
            />
          ))}
        </div>
      </section>

      {/* 5. Active Events & Food Festivals */}
      {data.activeEvents.length > 0 && (
        <section className="space-y-4">
          <CustomerSectionHeading
            title="Active Events & Food Festivals"
            subtitle="Limited-time chef menus curated for this branch"
            href="/customer/events"
            linkLabel="All Events"
          />
          <div className="grid gap-4 md:grid-cols-2">
            {data.activeEvents.map(({ event, items }) => (
              <Link
                key={event.id}
                href={`/customer/events/${event.id}`}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5 transition-all hover:border-amber-orange-500"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-orange-500">
                      <CalendarHeart className="h-4 w-4" />
                      Food Festival
                    </span>
                    <CustomerStatusBadge
                      label={event.effectiveStatus}
                      tone={
                        event.effectiveStatus === "Active" ? "success" : "gold"
                      }
                    />
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-bold text-[var(--sw-text)] group-hover:text-amber-orange-500">
                    {event.name}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
                    {event.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--sw-border)] pt-3 text-xs">
                  <span className="font-semibold text-[var(--sw-text-muted)]">
                    {items.length} special dishes
                  </span>
                  <span className="font-bold text-amber-orange-500">
                    Explore Event Menu &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. Popular Combinations & 7. Frequently Ordered Together */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <CustomerSectionHeading
            title="Popular Combinations"
            subtitle="Curated multi-dish pairings"
          />
          <div className="space-y-3">
            {data.popularCombinations.map((combo) => (
              <div
                key={combo.id}
                className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-sm font-bold text-[var(--sw-text)]">
                    {combo.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    <CustomerStatusBadge
                      label={combo.savingsLabel}
                      tone="success"
                    />
                    <span className="font-mono text-sm font-bold text-amber-orange-500">
                      {formatCurrencyPaise(combo.combinedPricePaise, currency)}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs font-medium text-[var(--sw-text-secondary)]">
                  Includes: {combo.items.join(" + ")}
                </p>
                <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
                  {combo.reason}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <CustomerSectionHeading
            title="Frequently Ordered Together"
            subtitle="Guest-favourite side pairings"
          />
          <div className="space-y-3">
            {data.frequentlyOrderedTogether.map((pair) => (
              <div
                key={pair.id}
                className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[var(--sw-text)]">
                    {pair.primaryItem}{" "}
                    <span className="text-amber-orange-500">+</span>{" "}
                    {pair.complementaryItem}
                  </p>
                  <CustomerStatusBadge
                    label={`${pair.pairPercentage}% match`}
                    tone="orange"
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--sw-text-secondary)]">
                  {pair.explanation}
                </p>
              </div>
            ))}
          </div>

          {/* 8. Recommended Add-ons preview */}
          <div className="pt-2">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--sw-text-muted)]">
              Quick Sides &amp; Add-ons
            </p>
            <div className="flex flex-wrap gap-2">
              {data.recommendedAddons.map((addon) => (
                <span
                  key={addon.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 py-1 text-xs text-[var(--sw-text)]"
                >
                  <span>{addon.name}</span>
                  <span className="font-mono font-bold text-amber-orange-500">
                    +{formatCurrencyPaise(addon.pricePaise, currency)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 9. Available Vouchers & 10. AI Food Assistant CTA */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 lg:col-span-2">
          <CustomerSectionHeading
            title="Demo Vouchers & Offers"
            subtitle="Tap to pre-apply on your cart"
            href="/customer/vouchers"
            linkLabel="All Vouchers"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {data.vouchers.slice(0, 4).map((v) => {
              const isApplied = appliedVoucherCode === v.code;
              return (
                <div
                  key={v.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-orange-500">
                        <TicketPercent className="h-3.5 w-3.5" />
                        {v.code}
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--sw-text-muted)]">
                        Min {formatCurrencyPaise(v.minOrderPaise, currency)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[var(--sw-text)]">
                      {v.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--sw-text-secondary)]">
                      {v.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void applyVoucherCode(v.code)}
                    className={`mt-3 inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors ${
                      isApplied
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-[var(--sw-accent-soft)] text-amber-orange-500 hover:bg-amber-orange-500 hover:text-charcoal-950"
                    }`}
                  >
                    {isApplied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Applied to Cart</span>
                      </>
                    ) : (
                      <span>Pre-apply {v.code}</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sw-gold)]">
              <Bot className="h-4 w-4" />
              Interactive AI Assistant
            </span>
            <h3 className="mt-2 font-serif text-xl font-bold text-[var(--sw-text)]">
              Not sure what to order?
            </h3>
            <p className="mt-1.5 text-sm text-[var(--sw-text-secondary)]">
              Ask our AI Dining Guide by text or voice for spice-matched
              picks, budget meals, or food pairings from this branch.
            </p>
          </div>
          <Link
            href="/customer/assistant"
            className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-amber-orange-500 px-4 text-xs font-bold text-charcoal-950 hover:bg-amber-orange-400"
          >
            <Flame className="h-4 w-4" />
            <span>Open AI Food Assistant</span>
          </Link>
        </section>
      </div>

      {/* 11. Recent Orders Quick Access */}
      <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
        <CustomerSectionHeading
          title="Recent Orders at This Branch"
          href="/customer/orders"
          linkLabel="All Orders"
        />
        {data.recentOrders.length === 0 ? (
          <p className="text-sm text-[var(--sw-text-muted)]">
            You haven&apos;t placed an order at {data.branch.name} yet.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.recentOrders.slice(0, 4).map((order) => (
              <Link
                key={order.id}
                href={`/customer/orders/${order.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-4 py-3 transition-colors hover:border-amber-orange-500/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <ReceiptText className="h-4 w-4 text-amber-orange-500" />
                    <span className="font-mono text-xs font-bold text-amber-orange-500">
                      {order.id}
                    </span>
                    <CustomerStatusBadge label={order.status} tone="gold" />
                  </div>
                  <p className="mt-1 truncate text-xs text-[var(--sw-text-secondary)]">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-sm font-bold text-[var(--sw-text)]">
                  {formatCurrencyPaise(order.totalPaise, currency)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
