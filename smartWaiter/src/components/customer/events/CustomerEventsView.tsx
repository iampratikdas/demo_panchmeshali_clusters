"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarHeart, CalendarRange } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerLoadingGrid,
  CustomerPageHeader,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerEventBundle } from "@/types/customer";

export function CustomerEventsView() {
  const service = useMemo(() => getCustomerService(), []);
  const { selectedBranchId, selectedBranch } = useCustomer();

  const [events, setEvents] = useState<CustomerEventBundle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const list = await service.getEvents(selectedBranchId);
        if (active) setEvents(list);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedBranchId, service]);

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow={selectedBranch?.name ?? "Seasonal"}
        title="Events & Food Festivals"
        description="Discover curated festivals and limited-time regional spreads hosted at this branch. Active events allow direct ordering."
      />

      {loading ? (
        <CustomerLoadingGrid count={3} />
      ) : events.length === 0 ? (
        <CustomerEmptyState
          icon={CalendarHeart}
          title="No active or upcoming festivals at this branch"
          description="Try switching branches in the top header or check back soon for upcoming seasonal menus."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map(({ event, items }) => {
            const isActive = event.effectiveStatus === "Active";
            return (
              <Link
                key={event.id}
                href={`/customer/events/${event.id}`}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 transition-all hover:border-amber-orange-500"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-orange-500">
                      <CalendarHeart className="h-4 w-4" />
                      Festival Showcase
                    </span>
                    <CustomerStatusBadge
                      label={event.effectiveStatus}
                      tone={
                        isActive
                          ? "success"
                          : event.effectiveStatus === "Scheduled"
                            ? "gold"
                            : "neutral"
                      }
                    />
                  </div>

                  <h2 className="mt-2 font-serif text-xl font-bold text-[var(--sw-text)] group-hover:text-amber-orange-500">
                    {event.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--sw-text-secondary)]">
                    {event.description}
                  </p>

                  <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--sw-text-muted)]">
                    <CalendarRange className="h-3.5 w-3.5" />
                    <span>
                      {event.startDate} &rarr; {event.endDate}
                    </span>
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--sw-border)] pt-3 text-xs">
                  <span className="font-semibold text-[var(--sw-text-secondary)]">
                    {items.length} curated dish{items.length === 1 ? "" : "es"}
                  </span>
                  <span className="font-bold text-amber-orange-500">
                    {isActive ? "Order Event Specials" : "Preview Menu"} &rarr;
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
