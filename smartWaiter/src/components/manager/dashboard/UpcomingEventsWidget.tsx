"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Sparkles } from "lucide-react";
import { ManagerStatusBadge } from "@/components/manager/common/ManagerUI";
import type { RestaurantEvent } from "@/types/manager";

export function UpcomingEventsWidget({
  events,
}: {
  events: RestaurantEvent[];
}) {
  return (
    <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles
            className="h-4 w-4 text-amber-orange-500"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Active &amp; Upcoming Events
          </h2>
        </div>
        <Link
          href="/manager/events"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          Manage Events{" "}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        {events.map((ev) => (
          <Link
            key={ev.id}
            href={`/manager/events/${ev.id}`}
            className="block rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5 transition-colors hover:border-[var(--sw-border-gold)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--sw-text)]">
                {ev.name}
              </p>
              <ManagerStatusBadge
                label={ev.status}
                tone={ev.status === "Active" ? "success" : "gold"}
              />
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-[var(--sw-text-muted)]">
              {ev.description}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--sw-text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-amber-orange-500" aria-hidden="true" />
                {ev.startDate} to {ev.endDate}
              </span>
              <span>{ev.eventType}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
