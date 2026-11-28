"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  CustomerEmptyState,
  CustomerPageHeader,
  DietaryDot,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { RestaurantTable } from "@/types/manager";

export function CustomerCartView() {
  const router = useRouter();
  const service = useMemo(() => getCustomerService(), []);
  const {
    selectedBranchId,
    selectedBranch,
    cartSummary,
    appliedVoucherCode,
    applyVoucherCode,
    refreshCustomerData,
  } = useCustomer();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [diningMode, setDiningMode] = useState<"takeaway" | "dine-in">(
    "takeaway"
  );
  const [selectedTableId, setSelectedTableId] = useState<string>("");
  const [guestNotes, setGuestNotes] = useState("");
  const [voucherDraft, setVoucherDraft] = useState<string | null>(null);
  const voucherInput = voucherDraft ?? appliedVoucherCode;
  const [voucherMessage, setVoucherMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      const available = await service.getAvailableTables(selectedBranchId);
      if (!active) return;
      setTables(available);
      if (available.length > 0) {
        setSelectedTableId((prev) =>
          available.some((t) => t.id === prev) ? prev : available[0].id
        );
      } else {
        setSelectedTableId("");
      }
    });
    return () => {
      active = false;
    };
  }, [selectedBranchId, service]);

  const currency = "₹";

  const handleQuantityChange = async (cartItemId: string, nextQty: number) => {
    setMutatingId(cartItemId);
    setOrderError(null);
    try {
      await service.updateCartQuantity(selectedBranchId, cartItemId, nextQty);
      await refreshCustomerData();
    } finally {
      setMutatingId(null);
    }
  };

  const handleRemove = async (cartItemId: string) => {
    setMutatingId(cartItemId);
    setOrderError(null);
    try {
      await service.removeCartItem(selectedBranchId, cartItemId);
      await refreshCustomerData();
    } finally {
      setMutatingId(null);
    }
  };

  const handleApplyVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      await applyVoucherCode("");
      setVoucherMessage(null);
      return;
    }

    const res = await service.validateVoucher(selectedBranchId, code);
    if (!res.eligible) {
      setVoucherMessage({
        type: "error",
        text: res.reason ?? "Voucher not applicable to current cart.",
      });
      return;
    }

    await applyVoucherCode(code);
    setVoucherMessage({
      type: "success",
      text: `Voucher ${code} applied! Saving ${formatCurrencyPaise(res.discountAmountPaise, currency)}.`,
    });
  };

  const handleClearVoucher = async () => {
    setVoucherDraft("");
    await applyVoucherCode("");
    setVoucherMessage(null);
  };

  const handlePlaceOrder = async () => {
    setPlacingOrder(true);
    setOrderError(null);
    try {
      const placed = await service.placeOrder({
        branchId: selectedBranchId,
        tableId: diningMode === "dine-in" ? selectedTableId : "takeaway",
        voucherCode: cartSummary.voucherCode || undefined,
        guestNotes: guestNotes.trim() || undefined,
      });
      await applyVoucherCode("");
      await refreshCustomerData();
      router.push(`/customer/orders/${placed.id}?placed=1`);
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : "Could not place order."
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow={selectedBranch?.name ?? "Branch Cart"}
        title="Your Dining Cart"
        description="Adjust quantities, inspect customizations, apply a demo voucher, and submit your order straight to the kitchen."
        actions={
          <Link
            href="/customer/menu"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3.5 text-xs font-semibold text-[var(--sw-text)]"
          >
            <Utensils className="h-4 w-4 text-amber-orange-500" />
            Add More Dishes
          </Link>
        }
      />

      {cartSummary.items.length === 0 ? (
        <CustomerEmptyState
          icon={ShoppingBag}
          title="Your branch cart is empty"
          description={`Explore fresh dishes available at ${selectedBranch?.name ?? "this branch"} to start ordering.`}
          action={
            <Link
              href="/customer/menu"
              className="rounded-xl bg-amber-orange-500 px-5 py-2.5 text-sm font-bold text-charcoal-950"
            >
              Browse Branch Menu
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cart Line Items */}
          <div className="space-y-3 lg:col-span-7">
            {cartSummary.items.map((item) => {
              const addonSum = item.selectedAddons.reduce(
                (sum, ad) => sum + ad.pricePaise,
                0
              );
              const unitWithAddons = item.unitPricePaise + addonSum;
              const lineTotal = unitWithAddons * item.quantity;
              const busy = mutatingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex gap-3.5 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <DietaryDot dietary={item.dietary} />
                        <Link
                          href={
                            item.eventId
                              ? `/customer/events/${item.eventId}`
                              : `/customer/menu/${item.foodItemId}`
                          }
                          className="truncate font-serif text-base font-bold text-[var(--sw-text)] hover:text-amber-orange-500"
                        >
                          {item.name}
                        </Link>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-amber-orange-500">
                        {formatCurrencyPaise(lineTotal, currency)}
                      </span>
                    </div>

                    {(item.selectedCustomizations.length > 0 ||
                      item.selectedAddons.length > 0 ||
                      item.preparationNote) && (
                      <div className="mt-1.5 space-y-0.5 text-xs text-[var(--sw-text-secondary)]">
                        {item.selectedCustomizations.length > 0 && (
                          <p>
                            Custom: {item.selectedCustomizations.join(", ")}
                          </p>
                        )}
                        {item.selectedAddons.length > 0 && (
                          <p>
                            Add-ons:{" "}
                            {item.selectedAddons
                              .map(
                                (a) =>
                                  `${a.name} (+${formatCurrencyPaise(a.pricePaise, currency)})`
                              )
                              .join(", ")}
                          </p>
                        )}
                        {item.preparationNote && (
                          <p className="italic text-[var(--sw-text-muted)]">
                            Note: {item.preparationNote}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-1 py-0.5">
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Decrease quantity for ${item.name}`}
                          onClick={() =>
                            void handleQuantityChange(item.id, item.quantity - 1)
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--sw-surface-muted)] disabled:opacity-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Increase quantity for ${item.name}`}
                          onClick={() =>
                            void handleQuantityChange(item.id, item.quantity + 1)
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--sw-surface-muted)] disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRemove(item.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Checkout Column */}
          <div className="space-y-4 lg:col-span-5">
            {/* Dining Mode & Optional Table Selector */}
            <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
              <h2 className="font-serif text-base font-bold text-[var(--sw-text)]">
                Service Type &amp; Table (Optional)
              </h2>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDiningMode("takeaway")}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    diningMode === "takeaway"
                      ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                      : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                  }`}
                >
                  Takeaway / Counter
                </button>
                <button
                  type="button"
                  onClick={() => setDiningMode("dine-in")}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    diningMode === "dine-in"
                      ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                      : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                  }`}
                >
                  Dine-In Table
                </button>
              </div>

              {diningMode === "dine-in" && (
                <div>
                  {tables.length === 0 ? (
                    <p className="text-xs text-amber-500">
                      All tables at {selectedBranch?.name} are currently
                      occupied. Switch to Takeaway or ask staff at reception.
                    </p>
                  ) : (
                    <>
                      <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                        Choose an Available Table
                      </label>
                      <select
                        aria-label="Choose dine-in table"
                        value={selectedTableId}
                        onChange={(e) => setSelectedTableId(e.target.value)}
                        className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
                      >
                        {tables.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.tableNumber} ({t.capacity} seats &middot;{" "}
                            {t.floorSection ?? "Main Dining"})
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                  Order Note for Chef / Waiter
                </label>
                <input
                  type="text"
                  value={guestNotes}
                  onChange={(e) => setGuestNotes(e.target.value)}
                  placeholder="Optional cutlery or serving instruction..."
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs text-[var(--sw-text)]"
                />
              </div>
            </section>

            {/* Demo Voucher Code */}
            <section className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 font-serif text-base font-bold text-[var(--sw-text)]">
                  <Tag className="h-4 w-4 text-amber-orange-500" />
                  Apply Demo Voucher
                </h2>
                <Link
                  href="/customer/vouchers"
                  className="text-xs font-semibold text-amber-orange-500 hover:underline"
                >
                  Browse Codes
                </Link>
              </div>

              <form onSubmit={(e) => void handleApplyVoucher(e)} className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherDraft(e.target.value)}
                  placeholder="e.g. WELCOME10, FOOD50"
                  className="min-h-10 flex-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 font-mono text-xs uppercase text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                />
                <Button type="submit" variant="secondary" size="md">
                  Apply
                </Button>
                {cartSummary.voucherCode && (
                  <button
                    type="button"
                    onClick={() => void handleClearVoucher()}
                    className="cursor-pointer rounded-xl border border-[var(--sw-border)] px-3 text-xs font-semibold text-rose-500"
                  >
                    Clear
                  </button>
                )}
              </form>

              {voucherMessage && (
                <p
                  className={`text-xs font-medium ${
                    voucherMessage.type === "success"
                      ? "text-emerald-500"
                      : "text-rose-500"
                  }`}
                >
                  {voucherMessage.text}
                </p>
              )}

              {cartSummary.voucherCode && !voucherMessage && (
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Voucher {cartSummary.voucherCode} active on this order.
                </p>
              )}
            </section>

            {/* Bill Breakdown & Place Order */}
            <section className="space-y-3 rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5">
              <h2 className="font-serif text-base font-bold text-[var(--sw-text)]">
                Bill Summary
              </h2>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[var(--sw-text-secondary)]">
                  <span>Items Subtotal ({cartSummary.itemCount})</span>
                  <span className="font-mono">
                    {formatCurrencyPaise(cartSummary.subtotalPaise, currency)}
                  </span>
                </div>

                {cartSummary.voucherDiscountPaise > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>
                      Voucher ({cartSummary.voucherCode ?? "Discount"})
                    </span>
                    <span className="font-mono">
                      -
                      {formatCurrencyPaise(
                        cartSummary.voucherDiscountPaise,
                        currency
                      )}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-[var(--sw-text-secondary)]">
                  <span>GST / Taxes ({cartSummary.taxRatePercent}%)</span>
                  <span className="font-mono">
                    {formatCurrencyPaise(cartSummary.taxPaise, currency)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-[var(--sw-border)] pt-2.5 text-base font-bold text-[var(--sw-text)]">
                  <span>Total Payable</span>
                  <span className="font-mono text-amber-orange-500">
                    {formatCurrencyPaise(
                      cartSummary.finalPayablePaise,
                      currency
                    )}
                  </span>
                </div>
              </div>

              {orderError && (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                  {orderError}
                </p>
              )}

              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={placingOrder}
                loadingText="Submitting Order..."
                disabled={
                  diningMode === "dine-in" &&
                  tables.length === 0
                }
                onClick={() => void handlePlaceOrder()}
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  Place Order &middot;{" "}
                  {formatCurrencyPaise(cartSummary.finalPayablePaise, currency)}
                </span>
              </Button>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
