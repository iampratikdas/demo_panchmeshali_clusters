"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardList } from "lucide-react";
import { ManagerStatusBadge } from "@/components/manager/common/ManagerUI";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import type { ManagerOrder } from "@/types/manager";

export function RecentOrdersWidget({
  orders,
  currencySymbol,
}: {
  orders: ManagerOrder[];
  currencySymbol: string;
}) {
  return (
    <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList
            className="h-4 w-4 text-amber-orange-500"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Recent Orders
          </h2>
        </div>
        <Link
          href="/manager/active-orders"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          Manage &amp; Discount{" "}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 space-y-2.5">
        {orders.slice(0, 4).map((order) => (
          <div
            key={order.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-amber-orange-500">
                  {order.id}
                </span>
                <span className="text-sm font-semibold text-[var(--sw-text)]">
                  {order.tableNumber}
                </span>
                {order.discounts.length > 0 && (
                  <ManagerStatusBadge label="Discounted" tone="gold" />
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--sw-text-muted)]">
                {order.customerName} · {order.items.length} dishes · Waiter:{" "}
                {order.waiterName}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-[var(--sw-text)]">
                {formatCurrencyPaise(order.totalPaise, currencySymbol)}
              </span>
              <ManagerStatusBadge
                label={order.status}
                tone={
                  order.status === "Ready" ||
                  order.status === "Served" ||
                  order.status === "Completed"
                    ? "success"
                    : order.status === "Preparing"
                      ? "gold"
                      : order.status === "Accepted"
                        ? "info"
                        : order.status === "Cancelled"
                          ? "danger"
                          : "warning"
                }
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
