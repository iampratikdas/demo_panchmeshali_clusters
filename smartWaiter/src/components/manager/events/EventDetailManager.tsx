"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ManagerEmptyState,
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { Button } from "@/components/ui/Button";
import { FOOD_CATEGORIES } from "@/lib/mock/manager-data";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import { getManagerService } from "@/lib/services/manager-service";
import type {
  DietaryPreference,
  EventMenuItem,
  FoodAvailability,
  FoodCategory,
  FoodItem,
  RestaurantEvent,
} from "@/types/manager";

export function EventDetailManager({ eventId }: { eventId: string }) {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [event, setEvent] = useState<RestaurantEvent | null>(null);
  const [menuItems, setMenuItems] = useState<EventMenuItem[]>([]);
  const [mainMenu, setMainMenu] = useState<FoodItem[]>([]);
  const [selectedMainDishId, setSelectedMainDishId] = useState("");
  const [customName, setCustomName] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customCategory, setCustomCategory] =
    useState<FoodCategory>("Festival Specials");
  const [customPriceRupees, setCustomPriceRupees] = useState("");
  const [customDietary, setCustomDietary] = useState<DietaryPreference>("veg");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!selectedBranchId) return;
    const [detail, mainList] = await Promise.all([
      managerService.getEventById(selectedBranchId, eventId),
      managerService.listFoodItems(selectedBranchId, false),
    ]);
    if (detail) {
      setEvent(detail.event);
      setMenuItems(detail.menuItems);
    } else {
      setEvent(null);
      setMenuItems([]);
    }
    setMainMenu(mainList);
    if (mainList.length > 0) {
      setSelectedMainDishId((prev) => prev || mainList[0].id);
    }
  }, [eventId, managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadDetail);
    return subscribeSharedStore(() => {
      void loadDetail();
    });
  }, [loadDetail]);

  const handleLinkMainDish = async () => {
    if (!selectedBranchId) return;
    const dish = mainMenu.find((d) => d.id === selectedMainDishId);
    if (!dish) return;
    await managerService.addEventMenuItem(selectedBranchId, eventId, {
      sourceFoodItemId: dish.id,
      name: dish.name,
      description: dish.description,
      category: dish.category,
      pricePaise: dish.pricePaise,
      dietary: dish.dietary,
      image: dish.image,
      availability: "available",
    });
    setFeedback(`Added "${dish.name}" to this event's independent menu.`);
    await loadDetail();
  };

  const handleAddExclusiveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId) return;
    const pricePaise = Math.round(Number(customPriceRupees) * 100);
    if (!customName.trim() || !Number.isFinite(pricePaise) || pricePaise <= 0) {
      return;
    }
    await managerService.addEventMenuItem(selectedBranchId, eventId, {
      name: customName.trim(),
      description: customDesc.trim() || "Limited-edition festival dish.",
      category: customCategory,
      pricePaise,
      dietary: customDietary,
      image: "/images/hero-dish.jpg",
      availability: "available",
    });
    setCustomName("");
    setCustomDesc("");
    setCustomPriceRupees("");
    setFeedback(
      "Added event-exclusive dish. It stays separate from the main restaurant menu."
    );
    await loadDetail();
  };

  const handlePriceBump = async (item: EventMenuItem, deltaPaise: number) => {
    if (!selectedBranchId) return;
    const nextPrice = Math.max(5000, item.pricePaise + deltaPaise);
    await managerService.updateEventMenuItem(
      selectedBranchId,
      eventId,
      item.id,
      {
        pricePaise: nextPrice,
      }
    );
    await loadDetail();
  };

  const handleToggleAvailability = async (item: EventMenuItem) => {
    if (!selectedBranchId) return;
    const next: FoodAvailability =
      item.availability === "available" ? "unavailable" : "available";
    await managerService.updateEventMenuItem(
      selectedBranchId,
      eventId,
      item.id,
      {
        availability: next,
      }
    );
    await loadDetail();
  };

  const handleRemove = async (itemId: string) => {
    if (!selectedBranchId) return;
    await managerService.removeEventMenuItem(
      selectedBranchId,
      eventId,
      itemId
    );
    setFeedback("Removed item from event menu.");
    await loadDetail();
  };

  if (!event) {
    return (
      <div className="space-y-4">
        <Link
          href="/manager/events"
          className="inline-flex items-center gap-2 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Events
        </Link>
        <ManagerEmptyState
          icon={Sparkles}
          title="Event not found"
          description="The requested festival or event could not be loaded."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/manager/events"
        className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>All Events &amp; Festivals</span>
      </Link>

      <ManagerPageHeader
        eyebrow={event.eventType}
        badge={event.status}
        title={event.name}
        subtitle={`${event.description} (${event.startDate} to ${event.endDate} · ${event.startTime}–${event.endTime})`}
      />

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-4 py-3 text-xs font-medium text-[var(--sw-text)] sm:text-sm"
        >
          {feedback}
        </div>
      )}

      {/* Add Existing Dish vs Add Event-Exclusive Dish */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Add From Main Restaurant Menu
          </h2>
          <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
            Creates an independent event menu entry so you can customize event
            pricing without altering the main menu.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedMainDishId}
              onChange={(e) => setSelectedMainDishId(e.target.value)}
              className="min-h-11 flex-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            >
              {mainMenu.map((dish) => (
                <option key={dish.id} value={dish.id}>
                  {dish.name} ({formatCurrencyPaise(dish.pricePaise)})
                </option>
              ))}
            </select>
            <Button variant="secondary" size="md" onClick={handleLinkMainDish}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add to Event</span>
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Add Event-Exclusive Dish
          </h2>
          <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
            Exclusive festival items remain scoped to this event only.
          </p>

          <form onSubmit={handleAddExclusiveDish} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Dish name (e.g. Cholar Dal & Luchi)"
                className="min-h-10 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
              <input
                type="number"
                required
                min="1"
                value={customPriceRupees}
                onChange={(e) => setCustomPriceRupees(e.target.value)}
                placeholder="Price (₹)"
                className="min-h-10 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={customCategory}
                onChange={(e) =>
                  setCustomCategory(e.target.value as FoodCategory)
                }
                className="min-h-10 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={customDietary}
                onChange={(e) =>
                  setCustomDietary(e.target.value as DietaryPreference)
                }
                className="min-h-10 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              >
                <option value="veg">Vegetarian</option>
                <option value="non-veg">Non-Vegetarian</option>
              </select>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Short tasting description"
                className="min-h-10 flex-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
              <Button type="submit" variant="primary" size="md">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Exclusive</span>
              </Button>
            </div>
          </form>
        </section>
      </div>

      {/* Event Menu List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-[var(--sw-text)]">
            Event Food Menu ({menuItems.length})
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sw-text-muted)]">
            <Calendar className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
            {event.status === "Active"
              ? "Currently visible in Waiter App"
              : `Status "${event.status}" — hidden from Waiter ordering`}
          </span>
        </div>

        {menuItems.length === 0 ? (
          <ManagerEmptyState
            icon={Sparkles}
            title="No dishes in this event menu yet"
            description="Add an existing restaurant dish or create an event-exclusive dish above."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--sw-border)]">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-semibold text-[var(--sw-text)]">
                        {item.name}
                      </h3>
                      <ManagerStatusBadge
                        label={
                          item.isEventExclusive ? "Exclusive" : "Linked Copy"
                        }
                        tone={item.isEventExclusive ? "gold" : "info"}
                      />
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--sw-text-muted)]">
                      {item.description}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-amber-orange-500">
                      {formatCurrencyPaise(item.pricePaise)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePriceBump(item, -2000)}
                    className="min-h-8 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2 text-xs font-semibold text-[var(--sw-text)] cursor-pointer"
                  >
                    -₹20
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePriceBump(item, 2000)}
                    className="min-h-8 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2 text-xs font-semibold text-[var(--sw-text)] cursor-pointer"
                  >
                    +₹20
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(item)}
                    className={`min-h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                      item.availability === "available"
                        ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-500"
                        : "border-rose-500/35 bg-rose-500/12 text-rose-400"
                    }`}
                  >
                    {item.availability === "available"
                      ? "Available"
                      : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Remove ${item.name} from event`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sw-border)] text-rose-400 hover:border-rose-400/50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
