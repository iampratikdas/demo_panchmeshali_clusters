"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MessageSquareWarning,
  ReceiptText,
  RefreshCw,
  Star,
  XCircle,
} from "lucide-react";
import {
  CustomerEmptyState,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { ManagerOrder, ManagerOrderStatus } from "@/types/manager";

const TIMELINE_STEPS: ManagerOrderStatus[] = [
  "Pending",
  "Accepted",
  "Preparing",
  "Ready",
  "Served",
  "Completed",
];

export function CustomerOrderDetailView({ orderId }: { orderId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justPlaced = searchParams.get("placed") === "1";

  const service = useMemo(() => getCustomerService(), []);
  const { branches, selectedBranchId, refreshCustomerData, orders } =
    useCustomer();

  const [order, setOrder] = useState<ManagerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const fetched = await service.getOrderById(orderId);
        if (active) setOrder(fetched);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [orderId, orders, service]);

  if (loading && !order) {
    return (
      <div className="h-80 animate-pulse rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
    );
  }

  if (!order) {
    return (
      <CustomerEmptyState
        icon={ReceiptText}
        title="Order not found"
        description="We couldn't find an order matching that ID."
        action={
          <Link
            href="/customer/orders"
            className="rounded-xl bg-amber-orange-500 px-4 py-2 text-xs font-bold text-charcoal-950"
          >
            Back to Orders
          </Link>
        }
      />
    );
  }

  const branchObj = branches.find((b) => b.id === order.branchId);
  const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);
  const isCancelled = order.status === "Cancelled";
  const isPaid = order.paymentStatus === "Successful";
  const canReview =
    order.status === "Served" || order.status === "Completed";

  const handleCancel = async () => {
    setBusyAction("cancel");
    setFeedback(null);
    try {
      const updated = await service.cancelOrder(order.id);
      setOrder(updated);
      await refreshCustomerData();
      setFeedback("Your pending order has been cancelled.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Could not cancel order."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleReorder = async () => {
    setBusyAction("reorder");
    setFeedback(null);
    try {
      const res = await service.reorderToCart(selectedBranchId, order.id);
      await refreshCustomerData();
      if (res.skippedItems.length > 0) {
        setFeedback(
          `Added available items to cart. Skipped unavailable dishes: ${res.skippedItems.join(", ")}.`
        );
      } else {
        router.push("/customer/cart");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Reorder failed.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/customer/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sw-text-secondary)] hover:text-amber-orange-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        <div className="flex items-center gap-2">
          <CustomerStatusBadge
            label={order.status}
            tone={isCancelled ? "danger" : "gold"}
          />
          <CustomerStatusBadge
            label={isPaid ? "Paid" : `Payment ${order.paymentStatus ?? "Pending"}`}
            tone={isPaid ? "success" : "warning"}
          />
        </div>
      </div>

      {justPlaced && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-500">
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            Order {order.id} placed successfully! The kitchen queue has been
            notified.
          </span>
          {!isPaid && (
            <Link
              href={`/customer/payments?orderId=${order.id}`}
              className="rounded-xl bg-amber-orange-500 px-3.5 py-2 text-xs font-bold text-charcoal-950"
            >
              Proceed to Mock Payment &rarr;
            </Link>
          )}
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-amber-orange-500/40 bg-[var(--sw-accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--sw-text)]">
          {feedback}
        </div>
      )}

      {/* Status Timeline */}
      <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
        <h1 className="font-serif text-xl font-bold text-[var(--sw-text)]">
          Order {order.id} &middot;{" "}
          <span className="text-amber-orange-500">
            {branchObj?.name ?? order.branchId}
          </span>
        </h1>
        <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
          {order.tableNumber} &middot; Assigned Waiter: {order.waiterName}
        </p>

        {isCancelled ? (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-500">
            <XCircle className="h-4 w-4" />
            <span>This order has been cancelled.</span>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div
                  key={step}
                  className={`rounded-xl border px-2.5 py-2 text-center text-xs font-semibold ${
                    reached
                      ? "border-amber-orange-500 bg-[var(--sw-accent-soft)] text-amber-orange-500"
                      : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-muted)]"
                  }`}
                >
                  {step}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Items & Bill Details */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 lg:col-span-7">
          <h2 className="font-serif text-base font-bold text-[var(--sw-text)]">
            Ordered Items
          </h2>
          <div className="divide-y divide-[var(--sw-border)]">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-bold text-[var(--sw-text)]">
                    {item.quantity}&times; {item.name}
                  </p>
                  {item.customizations.length > 0 && (
                    <p className="mt-0.5 text-xs text-[var(--sw-text-muted)]">
                      {item.customizations.join(", ")}
                    </p>
                  )}
                </div>
                <span className="font-mono text-sm font-semibold text-[var(--sw-text)]">
                  {formatCurrencyPaise(item.unitPricePaise * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 lg:col-span-5">
          <h2 className="font-serif text-base font-bold text-[var(--sw-text)]">
            Payment &amp; Actions
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[var(--sw-text-secondary)]">
              <span>Subtotal</span>
              <span className="font-mono">
                {formatCurrencyPaise(order.subtotalPaise)}
              </span>
            </div>
            {order.discountAmountPaise > 0 && (
              <div className="flex justify-between text-emerald-500">
                <span>
                  Discount {order.voucherCode ? `(${order.voucherCode})` : ""}
                </span>
                <span className="font-mono">
                  -{formatCurrencyPaise(order.discountAmountPaise)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[var(--sw-text-secondary)]">
              <span>Taxes (5%)</span>
              <span className="font-mono">
                {formatCurrencyPaise(order.taxPaise)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[var(--sw-border)] pt-2 font-bold text-[var(--sw-text)]">
              <span>Final Total</span>
              <span className="font-mono text-amber-orange-500">
                {formatCurrencyPaise(order.totalPaise)}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {!isPaid && !isCancelled && (
              <Link
                href={`/customer/payments?orderId=${order.id}`}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-amber-orange-500 px-4 text-xs font-bold text-charcoal-950"
              >
                <CreditCard className="h-4 w-4" />
                Complete Mock Payment
              </Link>
            )}

            {order.paymentId && (
              <Link
                href={`/customer/payments/${order.paymentId}`}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 text-xs font-bold text-emerald-500"
              >
                View Payment Receipt
              </Link>
            )}

            {order.status === "Pending" && (
              <Button
                type="button"
                variant="secondary"
                size="md"
                fullWidth
                isLoading={busyAction === "cancel"}
                onClick={() => void handleCancel()}
              >
                <XCircle className="h-4 w-4 text-rose-500" />
                <span>Cancel Pending Order</span>
              </Button>
            )}

            <Button
              type="button"
              variant="secondary"
              size="md"
              fullWidth
              isLoading={busyAction === "reorder"}
              onClick={() => void handleReorder()}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reorder at Current Branch</span>
            </Button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {canReview && (
                <Link
                  href="/customer/reviews"
                  className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] text-xs font-semibold text-[var(--sw-text)]"
                >
                  <Star className="h-3.5 w-3.5 text-amber-400" />
                  Leave Review
                </Link>
              )}
              <Link
                href={`/customer/complaints?orderId=${order.id}`}
                className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] text-xs font-semibold text-[var(--sw-text)]"
              >
                <MessageSquareWarning className="h-3.5 w-3.5 text-amber-orange-500" />
                Report Issue
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
