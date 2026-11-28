"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, ReceiptText, RefreshCw, XCircle } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerPageHeader,
  CustomerStatusBadge,
  type CustomerTone,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { ManagerOrderStatus } from "@/types/manager";

type OrderTab = "all" | "active" | "completed" | "cancelled";

function statusTone(status: ManagerOrderStatus): CustomerTone {
  switch (status) {
    case "Ready":
    case "Served":
    case "Completed":
      return "success";
    case "Preparing":
      return "gold";
    case "Accepted":
      return "info";
    case "Cancelled":
      return "danger";
    default:
      return "warning";
  }
}

export function CustomerOrdersView({
  initialTab = "all",
}: {
  initialTab?: OrderTab;
}) {
  const router = useRouter();
  const service = useMemo(() => getCustomerService(), []);
  const {
    orders,
    branches,
    selectedBranchId,
    refreshCustomerData,
  } = useCustomer();

  const [tab, setTab] = useState<OrderTab>(initialTab);
  const [branchFilter, setBranchFilter] = useState<"all" | "current">("all");
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      if (branchFilter === "current" && order.branchId !== selectedBranchId) {
        return false;
      }
      if (tab === "active") {
        return (
          order.status === "Pending" ||
          order.status === "Accepted" ||
          order.status === "Preparing" ||
          order.status === "Ready"
        );
      }
      if (tab === "completed") {
        return order.status === "Served" || order.status === "Completed";
      }
      if (tab === "cancelled") {
        return order.status === "Cancelled";
      }
      return true;
    });
  }, [branchFilter, orders, selectedBranchId, tab]);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    setNotice(null);
    try {
      await service.cancelOrder(orderId);
      await refreshCustomerData();
      setNotice(`Order ${orderId} was cancelled.`);
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not cancel order."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const handleReorder = async (orderId: string) => {
    setReorderingId(orderId);
    setNotice(null);
    try {
      const res = await service.reorderToCart(selectedBranchId, orderId);
      await refreshCustomerData();
      if (res.skippedItems.length > 0) {
        setNotice(
          `Added available dishes to cart. Unavailable at this branch: ${res.skippedItems.join(", ")}.`
        );
      } else {
        router.push("/customer/cart");
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Reorder failed.");
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow="Order Tracking"
        title={tab === "active" ? "Active Orders" : "My Orders"}
        description="Track kitchen prep progress in real time, settle bills with demo payment methods, or reorder previous meals."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/customer/orders"
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                tab === "all"
                  ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                  : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text)]"
              }`}
              onClick={() => setTab("all")}
            >
              All Orders
            </Link>
            <Link
              href="/customer/orders/active"
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                tab === "active"
                  ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                  : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text)]"
              }`}
              onClick={() => setTab("active")}
            >
              Active Queue
            </Link>
          </div>
        }
      />

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-orange-500/40 bg-[var(--sw-accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--sw-text)]">
          <span>{notice}</span>
          <Link href="/customer/cart" className="font-bold text-amber-orange-500 underline">
            Open Cart &rarr;
          </Link>
        </div>
      )}

      {/* Status + Branch Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "active", "completed", "cancelled"] as OrderTab[]).map(
            (t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  tab === t
                    ? "bg-amber-orange-500 text-charcoal-950"
                    : "bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                }`}
              >
                {t}
              </button>
            )
          )}
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setBranchFilter("all")}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              branchFilter === "all"
                ? "border-amber-orange-500 text-amber-orange-500"
                : "border-[var(--sw-border)] text-[var(--sw-text-muted)]"
            }`}
          >
            All Branches
          </button>
          <button
            type="button"
            onClick={() => setBranchFilter("current")}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              branchFilter === "current"
                ? "border-amber-orange-500 text-amber-orange-500"
                : "border-[var(--sw-border)] text-[var(--sw-text-muted)]"
            }`}
          >
            Current Branch Only
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <CustomerEmptyState
          icon={ReceiptText}
          title="No orders in this filter"
          description="Place an order from your branch menu or switch filters above."
          action={
            <Link
              href="/customer/menu"
              className="rounded-xl bg-amber-orange-500 px-4 py-2 text-xs font-bold text-charcoal-950"
            >
              Explore Menu
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const branchObj = branches.find((b) => b.id === order.branchId);
            const isPaid = order.paymentStatus === "Successful";
            const canCancel = order.status === "Pending";

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/customer/orders/${order.id}`}
                        className="font-mono text-sm font-bold text-amber-orange-500 hover:underline"
                      >
                        {order.id}
                      </Link>
                      <CustomerStatusBadge
                        label={order.status}
                        tone={statusTone(order.status)}
                      />
                      <CustomerStatusBadge
                        label={isPaid ? "Paid" : `Payment ${order.paymentStatus ?? "Pending"}`}
                        tone={isPaid ? "success" : "neutral"}
                      />
                    </div>
                    <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
                      {branchObj?.name ?? order.branchId} &middot;{" "}
                      {order.tableNumber} &middot;{" "}
                      {new Date(order.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>

                  <p className="font-mono text-base font-bold text-[var(--sw-text)]">
                    {formatCurrencyPaise(order.totalPaise)}
                  </p>
                </div>

                <p className="mt-3 text-xs text-[var(--sw-text-secondary)]">
                  {order.items
                    .map((i) => `${i.quantity}x ${i.name}`)
                    .join(" · ")}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--sw-border)] pt-3">
                  <Link
                    href={`/customer/orders/${order.id}`}
                    className="inline-flex min-h-8 items-center rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
                  >
                    Inspect Status
                  </Link>

                  {!isPaid && order.status !== "Cancelled" && (
                    <Link
                      href={`/customer/payments?orderId=${order.id}`}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-amber-orange-500 px-3 text-xs font-bold text-charcoal-950"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Pay Now
                    </Link>
                  )}

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === order.id}
                      onClick={() => void handleCancel(order.id)}
                      className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 px-3 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>
                        {cancellingId === order.id ? "Cancelling..." : "Cancel"}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={reorderingId === order.id}
                    onClick={() => void handleReorder(order.id)}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>
                      {reorderingId === order.id ? "Reordering..." : "Reorder"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
