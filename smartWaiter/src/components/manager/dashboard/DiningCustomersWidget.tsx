"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { ManagerStatusBadge } from "@/components/manager/common/ManagerUI";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import type { DiningSession } from "@/types/manager";

export function DiningCustomersWidget({
  sessions,
  currencySymbol,
}: {
  sessions: DiningSession[];
  currencySymbol: string;
}) {
  return (
    <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-amber-orange-500" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Currently Dining Customers
          </h2>
        </div>
        <Link
          href="/manager/customers"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          View all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        {sessions.map((session) => (
          <Link
            key={session.sessionId}
            href={`/manager/customers/${session.customer.id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 transition-colors hover:border-[var(--sw-border-gold)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-cream-50"
                style={{ backgroundColor: session.customer.avatarColor }}
              >
                {session.customer.avatarInitials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--sw-text)]">
                  {session.customer.name}
                </p>
                <p className="truncate text-xs text-[var(--sw-text-muted)]">
                  {session.tableNumber} · Waiter: {session.waiterName}
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="font-mono text-sm font-bold text-[var(--sw-text)]">
                {formatCurrencyPaise(session.order.totalPaise, currencySymbol)}
              </p>
              <ManagerStatusBadge
                label={session.order.status}
                tone={
                  session.order.status === "Ready"
                    ? "success"
                    : session.order.status === "Preparing"
                      ? "gold"
                      : "warning"
                }
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
