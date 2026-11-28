"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgePercent,
  CheckCircle2,
  ClipboardList,
  Receipt,
  Tag,
  X,
} from "lucide-react";
import {
  ConfirmActionModal,
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { Button } from "@/components/ui/Button";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import {
  getManagerService,
  ManagerDomainError,
} from "@/lib/services/manager-service";
import type {
  DiscountType,
  ManagerOrder,
  ManagerOrderStatus,
} from "@/types/manager";

const TAX_RATE_PERCENT = 5;

export function ActiveOrdersManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ManagerOrder | null>(null);

  // Discount Form State
  const [discountType, setDiscountType] = useState<DiscountType>("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [discountReason, setDiscountReason] = useState("");
  const [managerNote, setManagerNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!selectedBranchId) return;
    const list = await managerService.listActiveOrders(selectedBranchId);
    setOrders(list);
    setSelectedOrder((prev) =>
      prev ? list.find((o) => o.id === prev.id) ?? null : null
    );
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadOrders);
    return subscribeSharedStore(() => {
      void loadOrders();
    });
  }, [loadOrders]);

  const handleStatusChange = async (
    orderId: string,
    status: ManagerOrderStatus
  ) => {
    if (!selectedBranchId) return;
    await managerService.updateOrderStatus(selectedBranchId, orderId, status);
    setFeedback(`Order #${orderId} updated to ${status}.`);
    await loadOrders();
  };

  // Live preview of discounted math
  const discountPreview = useMemo(() => {
    if (!selectedOrder) return null;
    const rawNum = Number(discountValue);
    if (!Number.isFinite(rawNum) || rawNum <= 0) {
      return null;
    }

    const discountAmountPaise =
      discountType === "percentage"
        ? Math.min(
            selectedOrder.subtotalPaise,
            Math.round((selectedOrder.subtotalPaise * Math.min(100, rawNum)) / 100)
          )
        : Math.min(selectedOrder.subtotalPaise, Math.round(rawNum * 100));

    const discountedSubtotal = Math.max(
      0,
      selectedOrder.subtotalPaise - discountAmountPaise
    );
    const recalculatedTax = Math.round(
      (discountedSubtotal * TAX_RATE_PERCENT) / 100
    );
    const finalTotal = discountedSubtotal + recalculatedTax;

    return {
      discountAmountPaise,
      discountedSubtotal,
      recalculatedTax,
      finalTotal,
    };
  }, [selectedOrder, discountType, discountValue]);

  const handleValidateAndOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setDiscountError(null);
    if (!selectedOrder) return;

    const num = Number(discountValue);
    if (!Number.isFinite(num) || num <= 0) {
      setDiscountError("Discount value must be greater than zero.");
      return;
    }
    if (discountType === "percentage" && num > 100) {
      setDiscountError("Percentage discount cannot exceed 100%.");
      return;
    }
    if (
      discountType === "fixed" &&
      Math.round(num * 100) > selectedOrder.subtotalPaise
    ) {
      setDiscountError("Fixed discount cannot exceed the order subtotal.");
      return;
    }
    if (!discountReason.trim()) {
      setDiscountError("Please enter a discount reason before continuing.");
      return;
    }
    if (selectedOrder.discounts.length > 0) {
      setDiscountError(
        "An order-level discount has already been applied to this ticket."
      );
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmDiscount = async () => {
    if (!selectedOrder || !selectedBranchId) return;
    setDiscountError(null);
    try {
      const valueToPass =
        discountType === "percentage"
          ? Number(discountValue)
          : Math.round(Number(discountValue) * 100);

      await managerService.applyOrderDiscount(selectedBranchId, {
        orderId: selectedOrder.id,
        type: discountType,
        value: valueToPass,
        reason: discountReason,
        managerNote,
      });

      setConfirmOpen(false);
      setDiscountReason("");
      setManagerNote("");
      setFeedback(
        `Discount applied to #${selectedOrder.id} and synced to Waiter App.`
      );
      await loadOrders();
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ManagerDomainError) {
        setDiscountError(err.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Live Tickets & Billing Controls"
        badge="Synced With Waiter App"
        title="Active Order Management & Discounts"
        subtitle="Inspect order items, update preparation status, and apply validated percentage or fixed order-level discounts."
      />

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-400 sm:text-sm"
        >
          {feedback}
        </div>
      )}

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {orders.map((order) => (
          <div
            key={order.id}
            className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-semibold text-amber-orange-500">
                  {order.id}
                </span>
                <p className="text-sm font-semibold text-[var(--sw-text)]">
                  {order.customerName} · {order.tableNumber}
                </p>
              </div>
              <ManagerStatusBadge
                label={order.status}
                tone={
                  order.status === "Ready" ||
                  order.status === "Served" ||
                  order.status === "Completed"
                    ? "success"
                    : order.status === "Preparing"
                      ? "gold"
                      : order.status === "Cancelled"
                        ? "danger"
                        : "warning"
                }
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sw-border)] pt-3 text-xs">
              <span className="text-[var(--sw-text-muted)]">
                Waiter: {order.waiterName}
              </span>
              <span className="font-mono text-sm font-bold text-[var(--sw-text)]">
                {formatCurrencyPaise(order.totalPaise)}
              </span>
            </div>

            <div className="mt-3 flex gap-2">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => {
                  setDiscountError(null);
                  setSelectedOrder(order);
                }}
              >
                <Receipt className="h-4 w-4" aria-hidden="true" />
                <span>Details &amp; Discount</span>
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--sw-border)] bg-[var(--sw-surface)] text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                <th className="px-4 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Customer &amp; Table</th>
                <th className="px-4 py-3.5">Waiter</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Subtotal</th>
                <th className="px-4 py-3.5">Discount</th>
                <th className="px-4 py-3.5">Tax (5%)</th>
                <th className="px-4 py-3.5">Final Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sw-border)]">
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="transition-colors hover:bg-[var(--sw-surface-muted)]/45"
                >
                  <td className="px-4 py-4 font-mono text-xs font-semibold text-amber-orange-500">
                    {order.id}
                    <span className="mt-0.5 block font-sans text-[10px] font-normal text-[var(--sw-text-muted)]">
                      {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-[var(--sw-text)]">
                      {order.customerName}
                    </p>
                    <p className="text-xs text-[var(--sw-text-muted)]">
                      {order.tableNumber}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-xs text-[var(--sw-text-secondary)]">
                    {order.waiterName}
                  </td>
                  <td className="px-4 py-4 text-xs text-[var(--sw-text-muted)]">
                    {order.items.reduce((sum, i) => sum + i.quantity, 0)} items
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-[var(--sw-text-secondary)]">
                    {formatCurrencyPaise(order.subtotalPaise)}
                  </td>
                  <td className="px-4 py-4 font-mono text-xs">
                    {order.discountAmountPaise > 0 ? (
                      <span className="text-emerald-500">
                        -{formatCurrencyPaise(order.discountAmountPaise)}
                      </span>
                    ) : (
                      <span className="text-[var(--sw-text-muted)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-[var(--sw-text-muted)]">
                    {formatCurrencyPaise(order.taxPaise)}
                  </td>
                  <td className="px-4 py-4 font-mono font-bold text-[var(--sw-text)]">
                    {formatCurrencyPaise(order.totalPaise)}
                  </td>
                  <td className="px-4 py-4">
                    <select
                      aria-label={`Order status for ${order.id}`}
                      value={order.status}
                      onChange={(e) =>
                        handleStatusChange(
                          order.id,
                          e.target.value as ManagerOrderStatus
                        )
                      }
                      className="min-h-8 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2 text-xs font-semibold text-[var(--sw-text)]"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Ready">Ready</option>
                      <option value="Served">Served</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountError(null);
                        setSelectedOrder(order);
                      }}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 text-xs font-semibold text-[var(--sw-gold)] hover:border-amber-orange-500 cursor-pointer"
                    >
                      <BadgePercent className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect / Discount</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Discount Drawer Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="relative z-10 max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--sw-border)] pb-4">
                <div>
                  <span className="font-mono text-xs font-semibold text-amber-orange-500">
                    {selectedOrder.id} · {selectedOrder.tableNumber}
                  </span>
                  <h2
                    id="order-detail-title"
                    className="mt-0.5 font-display text-2xl font-semibold text-[var(--sw-text)]"
                  >
                    {selectedOrder.customerName}
                  </h2>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    Assigned Waiter: {selectedOrder.waiterName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order details"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Ordered Items */}
              <div className="mt-4 space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                  <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                  Ordered Dishes &amp; Customizations
                </h3>
                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[var(--sw-text)]">
                        {item.quantity}× {item.name}
                      </p>
                      {item.customizations.length > 0 && (
                        <p className="mt-0.5 text-[11px] text-amber-orange-500">
                          Customizations: {item.customizations.join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="font-mono font-semibold text-[var(--sw-text)]">
                      {formatCurrencyPaise(item.unitPricePaise * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals Summary */}
              <div className="mt-4 space-y-1.5 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--sw-text-muted)]">
                    Original Subtotal
                  </span>
                  <span className="font-mono text-[var(--sw-text)]">
                    {formatCurrencyPaise(selectedOrder.subtotalPaise)}
                  </span>
                </div>
                {selectedOrder.discountAmountPaise > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>Applied Discount</span>
                    <span className="font-mono">
                      -{formatCurrencyPaise(selectedOrder.discountAmountPaise)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--sw-text-muted)]">
                    Tax ({TAX_RATE_PERCENT}% GST)
                  </span>
                  <span className="font-mono text-[var(--sw-text)]">
                    {formatCurrencyPaise(selectedOrder.taxPaise)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--sw-border)] pt-2 text-sm font-bold text-[var(--sw-text)]">
                  <span>Final Total</span>
                  <span className="font-mono text-amber-orange-500">
                    {formatCurrencyPaise(selectedOrder.totalPaise)}
                  </span>
                </div>
              </div>

              {/* Discount History */}
              {selectedOrder.discounts.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-500">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Discount History
                  </h3>
                  {selectedOrder.discounts.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs"
                    >
                      <p className="font-semibold text-[var(--sw-text)]">
                        {d.type === "percentage"
                          ? `${d.value}% Off`
                          : `${formatCurrencyPaise(d.discountAmountPaise)} Off`}{" "}
                        (Saved {formatCurrencyPaise(d.discountAmountPaise)}) —{" "}
                        {d.reason}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--sw-text-muted)]">
                        Applied by {d.appliedByManager} at{" "}
                        {new Date(d.appliedAt).toLocaleString("en-IN")}
                        {d.managerNote ? ` · Note: ${d.managerNote}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Apply Discount Form */}
              {selectedOrder.discounts.length === 0 && (
                <form
                  onSubmit={handleValidateAndOpenConfirm}
                  className="mt-5 space-y-3 rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface)] p-4"
                >
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-amber-orange-500" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[var(--sw-text)]">
                      Apply Order-Level Discount
                    </h3>
                  </div>

                  {discountError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {discountError}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                        Discount Type
                      </label>
                      <select
                        value={discountType}
                        onChange={(e) =>
                          setDiscountType(e.target.value as DiscountType)
                        }
                        className="mt-1 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-sm text-[var(--sw-text)]"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed Amount (₹)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                        {discountType === "percentage"
                          ? "Percentage (1–100%)"
                          : "Amount in ₹"}
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="mt-1 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-sm text-[var(--sw-text)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                      Discount Reason *
                    </label>
                    <input
                      type="text"
                      value={discountReason}
                      onChange={(e) => setDiscountReason(e.target.value)}
                      placeholder="e.g. Festival Guest Privilege / Service Recovery"
                      className="mt-1 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-sm text-[var(--sw-text)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                      Manager Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={managerNote}
                      onChange={(e) => setManagerNote(e.target.value)}
                      placeholder="Internal shift log note"
                      className="mt-1 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-sm text-[var(--sw-text)]"
                    />
                  </div>

                  {discountPreview && (
                    <div className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-3 text-xs">
                      <p className="font-semibold text-[var(--sw-gold)]">
                        Recalculated Preview
                      </p>
                      <p className="mt-1 text-[var(--sw-text-secondary)]">
                        Original:{" "}
                        {formatCurrencyPaise(selectedOrder.subtotalPaise)} →
                        Discount: -
                        {formatCurrencyPaise(discountPreview.discountAmountPaise)}{" "}
                        → Discounted Subtotal:{" "}
                        {formatCurrencyPaise(discountPreview.discountedSubtotal)}{" "}
                        + GST:{" "}
                        {formatCurrencyPaise(discountPreview.recalculatedTax)} ={" "}
                        <strong className="text-amber-orange-500">
                          {formatCurrencyPaise(discountPreview.finalTotal)}
                        </strong>
                      </p>
                    </div>
                  )}

                  <Button type="submit" variant="primary" size="md" fullWidth>
                    Review &amp; Apply Discount
                  </Button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmActionModal
        isOpen={confirmOpen}
        title="Confirm Order Discount"
        message={
          selectedOrder && discountPreview
            ? `Apply ${formatCurrencyPaise(discountPreview.discountAmountPaise)} discount to Order #${selectedOrder.id}? New final total will be ${formatCurrencyPaise(discountPreview.finalTotal)} (including ${TAX_RATE_PERCENT}% GST).`
            : ""
        }
        confirmLabel="Apply Discount"
        onConfirm={handleConfirmDiscount}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
