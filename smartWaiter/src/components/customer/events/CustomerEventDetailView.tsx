"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarHeart, CalendarRange, Lock } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerFoodCard,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerEventBundle, CustomerFoodItem } from "@/types/customer";

export function CustomerEventDetailView({ eventId }: { eventId: string }) {
  const service = useMemo(() => getCustomerService(), []);
  const { selectedBranchId, refreshCustomerData } = useCustomer();

  const [bundle, setBundle] = useState<CustomerEventBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const res = await service.getEventDetail(selectedBranchId, eventId);
        if (active) setBundle(res);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [eventId, selectedBranchId, service]);

  const handleAddEventItem = async (item: CustomerFoodItem) => {
    if (!bundle) return;
    setAddingId(item.id);
    setFeedback(null);
    try {
      await service.addToCart({
        branchId: selectedBranchId,
        foodItemId: item.id,
        eventId: bundle.event.id,
        quantity: 1,
      });
      await refreshCustomerData();
      setFeedback(`Added "${item.name}" from ${bundle.event.name} to cart.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Could not add festival dish."
      );
    } finally {
      setAddingId(null);
    }
  };

  if (loading) {
    return (
      <div className="h-80 animate-pulse rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
    );
  }

  if (!bundle) {
    return (
      <CustomerEmptyState
        icon={CalendarHeart}
        title="Event not found for this branch"
        description="This food festival may belong to a different branch location."
        action={
          <Link
            href="/customer/events"
            className="rounded-xl bg-amber-orange-500 px-4 py-2 text-sm font-semibold text-charcoal-950"
          >
            Back to Events
          </Link>
        }
      />
    );
  }

  const isActiveEvent = bundle.event.effectiveStatus === "Active";

  return (
    <div className="space-y-6">
      <Link
        href="/customer/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sw-text-secondary)] hover:text-amber-orange-500"
      >
        <ArrowLeft className="h-4 w-4" />
        All Branch Events
      </Link>

      <section className="rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CustomerStatusBadge
            label={bundle.event.effectiveStatus}
            tone={isActiveEvent ? "success" : "gold"}
          />
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sw-text-muted)]">
            <CalendarRange className="h-3.5 w-3.5" />
            {bundle.event.startDate} &rarr; {bundle.event.endDate}
          </span>
        </div>

        <h1 className="mt-3 font-serif text-2xl font-bold text-[var(--sw-text)] sm:text-3xl">
          {bundle.event.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--sw-text-secondary)]">
          {bundle.event.description}
        </p>

        {!isActiveEvent && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-500">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              Ordering is currently disabled because this festival status is{" "}
              {bundle.event.effectiveStatus}.
            </span>
          </div>
        )}
      </section>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-500">
          <span>{feedback}</span>
          <Link href="/customer/cart" className="font-bold underline">
            Open Cart &rarr;
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {bundle.items.map((item) => (
          <CustomerFoodCard
            key={item.id}
            item={item}
            currencySymbol="₹"
            badgeLabel="Festival Special"
            onQuickAdd={
              isActiveEvent ? (target) => void handleAddEventItem(target) : undefined
            }
            addingId={addingId}
          />
        ))}
      </div>
    </div>
  );
}
