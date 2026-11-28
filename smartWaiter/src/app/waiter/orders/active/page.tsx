"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ClipboardList, Sparkles } from "lucide-react";
import { WaiterLayout } from "@/components/waiter/layout/WaiterLayout";
import { Button } from "@/components/ui/Button";
import { getWaiterService } from "@/lib/services/waiter-service";

export default function ActiveOrdersPage() {
  const waiterService = useMemo(() => getWaiterService(), []);
  const [notice, setNotice] = useState<string | null>(null);

  const handleCompleteDining = async (orderId: string, tableNumber: string) => {
    await waiterService.completeDiningSession(orderId);
    setNotice(
      `Ended dining session for #${orderId}. ${tableNumber} transitioned to Cleaning and awaits clearing.`
    );
  };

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
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot.restaurant.branch} · Live Kitchen &amp; Table Sync
            </span>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--sw-text)]">
              Active Orders
            </h1>
            <p className="mt-1.5 text-sm text-[var(--sw-text-muted)]">
              Includes Manager-applied discounts in real time. Completing a
              guest&apos;s dining session transitions their table to Cleaning.
            </p>

            {notice && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-400 sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <div className="mt-6 space-y-3">
              {snapshot.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-amber-orange-500">
                        {order.id}
                      </span>
                      <span className="text-sm font-semibold text-[var(--sw-text)]">
                        {order.tableNumber}
                      </span>
                      <span className="rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--sw-gold)]">
                        {order.status}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
                      {order.itemsCount} items · Submitted {order.submittedAt} ·{" "}
                      <strong className="font-mono text-[var(--sw-text)]">
                        {snapshot.restaurant.currencySymbol}
                        {order.totalAmount}
                      </strong>
                    </p>

                    {order.discountAppliedLabel && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {order.discountAppliedLabel}
                      </p>
                    )}
                  </div>

                  {order.status !== "Served" && (
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() =>
                        handleCompleteDining(order.id, order.tableNumber)
                      }
                    >
                      Guest Left (→ Cleaning)
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </WaiterLayout>
  );
}
