"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Armchair,
  ArrowLeft,
  CheckCircle2,
  ClipboardPlus,
  Users,
} from "lucide-react";
import { WaiterLayout } from "@/components/waiter/layout/WaiterLayout";
import { Button } from "@/components/ui/Button";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import { getWaiterService } from "@/lib/services/waiter-service";
import type { RestaurantTable } from "@/types/manager";
import type { TrendingDish } from "@/types/waiter";

export default function NewOrderPage() {
  const waiterService = useMemo(() => getWaiterService(), []);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [dishes, setDishes] = useState<TrendingDish[]>([]);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [selectedDishId, setSelectedDishId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [guestNotes, setGuestNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOrderData = useCallback(async () => {
    const [tblList, dishList] = await Promise.all([
      waiterService.getBranchTables(),
      waiterService.getTrendingDishes("today"),
    ]);
    setTables(tblList);
    setDishes(dishList);
    if (dishList.length > 0) {
      setSelectedDishId((prev) =>
        dishList.some((d) => d.id === prev) ? prev : dishList[0].id
      );
    }
  }, [waiterService]);

  useEffect(() => {
    void Promise.resolve().then(loadOrderData);
    return subscribeSharedStore(() => {
      void loadOrderData();
    });
  }, [loadOrderData]);

  const handleStartOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    if (!selectedTableId) {
      setErrorMsg("Select an available table first.");
      return;
    }

    try {
      const order = await waiterService.startTableOrderSession({
        tableId: selectedTableId,
        customerName,
        foodItemId: selectedDishId,
        quantity: Number(quantity) || 1,
        guestNotes,
      });
      setFeedback(
        `Started order #${order.id} on ${order.tableNumber}. Table is now Occupied and synced with the Manager Dashboard.`
      );
      setSelectedTableId("");
      setCustomerName("");
      setGuestNotes("");
      await loadOrderData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to start order."
      );
    }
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
              <ClipboardPlus className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot.restaurant.branch} · Live Table Selection
            </span>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--sw-text)]">
              Start New Table Order
            </h1>
            <p className="mt-1.5 text-sm text-[var(--sw-text-muted)]">
              Tables marked Occupied, Reserved, Cleaning, or Out of Service by
              the Manager cannot be seated. Archived tables are hidden.
            </p>

            {feedback && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-400 sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm"
              >
                {errorMsg}
              </div>
            )}

            {/* Branch Tables Grid */}
            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                1. Choose Available Table
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {tables.map((table) => {
                  const isAvailable = table.status === "available";
                  const isSelected = selectedTableId === table.id;
                  return (
                    <button
                      key={table.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedTableId(table.id)}
                      className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                        isSelected
                          ? "border-amber-orange-500 bg-[var(--sw-accent-soft)] ring-2 ring-amber-orange-500/30 cursor-pointer"
                          : isAvailable
                            ? "border-emerald-500/35 bg-emerald-500/8 hover:border-amber-orange-500 cursor-pointer"
                            : "border-[var(--sw-border)] bg-[var(--sw-surface)] opacity-55 cursor-not-allowed"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-mono text-sm font-bold text-[var(--sw-text)]">
                        <Armchair className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
                        {table.tableNumber}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-[11px] text-[var(--sw-text-muted)]">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {table.capacity} seats
                      </span>
                      <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                        {table.status.replaceAll("_", " ")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleStartOrder} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Guest Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Walk-in Guest"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Initial Dish (Synced Menu)
                  </label>
                  <select
                    value={selectedDishId}
                    onChange={(e) => setSelectedDishId(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                  >
                    {dishes.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({snapshot.restaurant.currencySymbol}
                        {d.price})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Guest Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={guestNotes}
                    onChange={(e) => setGuestNotes(e.target.value)}
                    placeholder="e.g. Less oil, no chili"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!selectedTableId || dishes.length === 0}
              >
                Seat Guest &amp; Start Order
              </Button>
            </form>
          </section>
        </div>
      )}
    </WaiterLayout>
  );
}
