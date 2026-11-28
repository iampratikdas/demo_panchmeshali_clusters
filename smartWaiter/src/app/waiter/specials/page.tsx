"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { WaiterLayout } from "@/components/waiter/layout/WaiterLayout";

export default function SpecialsPage() {
  return (
    <WaiterLayout>
      {({ snapshot }) => (
        <div className="mx-auto max-w-4xl space-y-6 py-4">
          <Link
            href="/waiter"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Waiter Dashboard</span>
          </Link>

          <section className="rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 sm:p-8">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-orange-500">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Synced With Manager Events
            </span>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--sw-text)]">
              Today&apos;s Specials &amp; Active Festivals
            </h1>
            <p className="mt-2 text-sm text-[var(--sw-text-muted)]">
              Active festivals configured in the Manager Portal automatically
              appear here for tableside recommendation.
            </p>

            {snapshot.activeEvents.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-5 text-sm text-[var(--sw-text-muted)]">
                No active food festivals right now. Check back once the Manager
                activates a scheduled event.
              </p>
            ) : (
              <div className="mt-6 space-y-6">
                {snapshot.activeEvents.map((ev) => (
                  <div key={ev.eventId} className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-2xl font-semibold text-[var(--sw-text)]">
                        {ev.eventName}
                      </h2>
                      <span className="rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                        Active · {ev.eventType}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {ev.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3.5 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5"
                        >
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--sw-border)]">
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--sw-text)]">
                              {item.name}
                            </p>
                            <p className="text-xs text-[var(--sw-text-muted)]">
                              {item.category} ·{" "}
                              {item.dietary === "veg" ? "Veg" : "Non-Veg"}
                            </p>
                            <p className="mt-1 font-mono text-sm font-bold text-amber-orange-500">
                              {snapshot.restaurant.currencySymbol}
                              {item.price}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </WaiterLayout>
  );
}
