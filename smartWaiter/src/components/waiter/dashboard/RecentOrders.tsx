"use client";

import React, { useState } from "react";
import { Clock, Utensils } from "lucide-react";
import { SectionHeader } from "@/components/waiter/common/SectionHeader";
import { EmptyState } from "@/components/waiter/common/EmptyState";
import type { OrderStatus, WaiterOrderRecord } from "@/types/waiter";

interface RecentOrdersProps {
  orders: WaiterOrderRecord[];
  currencySymbol: string;
}

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  Pending:
    "border-amber-orange-500/35 bg-amber-orange-500/12 text-amber-orange-500",
  Accepted:
    "border-sky-500/35 bg-sky-500/12 text-sky-400",
  Preparing:
    "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]",
  Ready:
    "border-emerald-500/35 bg-emerald-500/12 text-emerald-400",
  Served:
    "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-muted)]",
  Completed:
    "border-emerald-500/35 bg-emerald-500/12 text-emerald-500",
  Cancelled:
    "border-rose-500/35 bg-rose-500/12 text-rose-500",
};

const FILTER_OPTIONS: ("All" | OrderStatus)[] = [
  "All",
  "Pending",
  "Accepted",
  "Preparing",
  "Ready",
  "Served",
];

export function RecentOrders({ orders, currencySymbol }: RecentOrdersProps) {
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");

  const filteredOrders =
    statusFilter === "All"
      ? orders
      : orders.filter((order) => order.status === statusFilter);

  return (
    <section aria-labelledby="recent-orders-heading" className="space-y-4">
      <SectionHeader
        eyebrow="Kitchen Handoff Log"
        title="Recent Orders"
        subtitle="Track recently submitted tickets and live preparation statuses."
        action={
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer ${
                    active
                      ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                      : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        }
      />

      {filteredOrders.length === 0 ? (
        <EmptyState
          title={`No ${statusFilter.toLowerCase()} orders`}
          description="Try selecting another status filter to view orders from your shift."
        />
      ) : (
        <>
          {/* Mobile & Small Tablet Card List */}
          <div className="space-y-3 md:hidden">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-orange-500">
                      {order.id}
                    </span>
                    <span className="text-sm font-semibold text-[var(--sw-text)]">
                      {order.tableNumber}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASSES[order.status]}`}
                  >
                    {order.status}
                  </span>
                </div>

                {order.guestNotes && (
                  <p className="mt-2 text-xs text-[var(--sw-text-muted)]">
                    Note: {order.guestNotes}
                  </p>
                )}
                {order.discountAppliedLabel && (
                  <p className="mt-1 text-[11px] font-semibold text-emerald-500">
                    {order.discountAppliedLabel}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-[var(--sw-border)] pt-2.5 text-xs text-[var(--sw-text-muted)]">
                  <span>{order.itemsCount} items</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {order.submittedAt}
                  </span>
                  <span className="font-mono text-sm font-semibold text-[var(--sw-text)]">
                    {currencySymbol}
                    {order.totalAmount}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--sw-border)] bg-[var(--sw-surface)] text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                    <th className="px-5 py-3.5">Order ID</th>
                    <th className="px-5 py-3.5">Table</th>
                    <th className="px-5 py-3.5">Items</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sw-border)]">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition-colors hover:bg-[var(--sw-surface-muted)]/50"
                    >
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-amber-orange-500">
                        {order.id}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 font-medium text-[var(--sw-text)]">
                          <Utensils
                            className="h-3.5 w-3.5 text-[var(--sw-text-muted)]"
                            aria-hidden="true"
                          />
                          <span>{order.tableNumber}</span>
                        </div>
                        {order.guestNotes && (
                          <p className="mt-0.5 text-xs text-[var(--sw-text-muted)]">
                            {order.guestNotes}
                          </p>
                        )}
                        {order.discountAppliedLabel && (
                          <p className="mt-0.5 text-[11px] font-semibold text-emerald-500">
                            {order.discountAppliedLabel}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-[var(--sw-text-secondary)]">
                        {order.itemsCount} items
                      </td>
                      <td className="px-5 py-4 font-mono font-semibold text-[var(--sw-text)]">
                        {currencySymbol}
                        {order.totalAmount}
                      </td>
                      <td className="px-5 py-4 text-xs text-[var(--sw-text-muted)]">
                        {order.submittedAt}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_BADGE_CLASSES[order.status]}`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
