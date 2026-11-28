"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Archive,
  Clock,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  ConfirmActionModal,
  ManagerEmptyState,
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { FoodItemFormModal } from "@/components/manager/food-menu/FoodItemFormModal";
import { Button } from "@/components/ui/Button";
import { FOOD_CATEGORIES } from "@/lib/mock/manager-data";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import {
  getManagerService,
  type UpsertFoodInput,
} from "@/lib/services/manager-service";
import type {
  FoodAvailability,
  FoodCategory,
  FoodItem,
} from "@/types/manager";

type MenuFilterTab =
  | "all"
  | "available"
  | "unavailable"
  | "veg"
  | "non-veg"
  | "archived";

export function FoodMenuManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranch, selectedBranchId } = useBranch();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<MenuFilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | FoodCategory>(
    "all"
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<FoodItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    if (!selectedBranchId) return;
    const list = await managerService.listFoodItems(selectedBranchId, true);
    setItems(list);
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadMenu);
    return subscribeSharedStore(() => {
      void loadMenu();
    });
  }, [loadMenu]);

  const filteredItems = items.filter((item) => {
    if (activeFilter === "archived") {
      if (!item.isArchived) return false;
    } else {
      if (item.isArchived) return false;
      if (activeFilter === "available" && item.availability !== "available") {
        return false;
      }
      if (activeFilter === "unavailable" && item.availability === "available") {
        return false;
      }
      if (activeFilter === "veg" && item.dietary !== "veg") return false;
      if (activeFilter === "non-veg" && item.dietary !== "non-veg") {
        return false;
      }
    }

    if (categoryFilter !== "all" && item.category !== categoryFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const handleSaveFood = async (input: UpsertFoodInput) => {
    if (!selectedBranchId) return;
    if (editingItem) {
      await managerService.updateFoodItem(
        selectedBranchId,
        editingItem.id,
        input
      );
      setFeedback(
        `Updated "${input.name}" for ${selectedBranch?.name ?? "this branch"}.`
      );
    } else {
      await managerService.createFoodItem(selectedBranchId, input);
      setFeedback(`Added "${input.name}" to the live restaurant menu.`);
    }
    setEditingItem(null);
    await loadMenu();
  };

  const handleAvailabilityChange = async (
    item: FoodItem,
    availability: FoodAvailability
  ) => {
    if (!selectedBranchId) return;
    await managerService.updateFoodAvailability(
      selectedBranchId,
      item.id,
      availability
    );
    setFeedback(
      `"${item.name}" marked ${availability} for ${selectedBranch?.name ?? "branch"}.`
    );
    await loadMenu();
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget || !selectedBranchId) return;
    await managerService.archiveFoodItem(selectedBranchId, archiveTarget.id);
    setFeedback(
      `Archived "${archiveTarget.name}". Historical order references remain intact.`
    );
    setArchiveTarget(null);
    await loadMenu();
  };

  const handleRestore = async (item: FoodItem) => {
    if (!selectedBranchId) return;
    await managerService.restoreFoodItem(selectedBranchId, item.id);
    setFeedback(`Restored "${item.name}" to active menu.`);
    await loadMenu();
  };

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Main Restaurant Catalog"
        badge="Synced With Waiter App"
        title="Food Menu Management"
        subtitle="Add, edit, disable, or archive dishes. Unavailable and archived dishes are automatically excluded from Waiter ordering."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Food Item</span>
          </Button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-4 py-3 text-xs font-medium text-[var(--sw-text)] sm:text-sm"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold text-amber-orange-500 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sw-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes by name, category, or description..."
              className="min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] pl-10 pr-4 text-sm text-[var(--sw-text)] placeholder:text-[var(--sw-text-muted)] focus:border-amber-orange-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by food category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "all" | FoodCategory)
            }
            className="min-h-11 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {FOOD_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "All Items" },
              { id: "available", label: "Available" },
              { id: "unavailable", label: "Unavailable / Disabled" },
              { id: "veg", label: "Vegetarian" },
              { id: "non-veg", label: "Non-Vegetarian" },
              { id: "archived", label: "Archived" },
            ] as { id: MenuFilterTab; label: string }[]
          ).map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                    : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Food Grid */}
      {filteredItems.length === 0 ? (
        <ManagerEmptyState
          icon={UtensilsCrossed}
          title="No matching dishes"
          description="Try clearing your search query or switching menu filters."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] shadow-sm transition-colors hover:border-[var(--sw-border-gold)]"
            >
              <div>
                <div className="relative aspect-[16/9] w-full bg-[var(--sw-surface-muted)]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 380px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/75 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-950/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cream-100">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          item.dietary === "veg"
                            ? "bg-emerald-400"
                            : "bg-rose-400"
                        }`}
                      />
                      {item.dietary === "veg" ? "Veg" : "Non-Veg"}
                    </span>

                    <ManagerStatusBadge
                      label={
                        item.isArchived
                          ? "Archived"
                          : item.availability === "available"
                            ? "Available"
                            : item.availability === "disabled"
                              ? "Disabled"
                              : "Unavailable"
                      }
                      tone={
                        item.isArchived
                          ? "neutral"
                          : item.availability === "available"
                            ? "success"
                            : item.availability === "disabled"
                              ? "warning"
                              : "danger"
                      }
                    />
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-orange-500">
                        {item.category}
                      </p>
                      <h2 className="mt-0.5 truncate text-base font-semibold text-[var(--sw-text)]">
                        {item.name}
                      </h2>
                    </div>
                    <span className="shrink-0 font-mono text-base font-bold text-[var(--sw-text)]">
                      {formatCurrencyPaise(item.pricePaise)}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--sw-text-muted)]">
                    {item.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[var(--sw-text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles
                        className="h-3 w-3 text-amber-orange-500"
                        aria-hidden="true"
                      />
                      Popularity {item.popularityScore}%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {item.prepTimeMinutes}m prep
                    </span>
                    <span>
                      Added {new Date(item.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--sw-border)] bg-[var(--sw-surface)] px-4 py-3">
                {!item.isArchived ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`avail-${item.id}`}
                        className="text-[11px] font-medium text-[var(--sw-text-muted)]"
                      >
                        Status
                      </label>
                      <select
                        id={`avail-${item.id}`}
                        value={item.availability}
                        onChange={(e) =>
                          handleAvailabilityChange(
                            item,
                            e.target.value as FoodAvailability
                          )
                        }
                        className="min-h-8 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2.5 text-xs font-medium text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                      >
                        <option value="available">Available</option>
                        <option value="unavailable">Unavailable</option>
                        <option value="disabled">Temporarily Disabled</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setFormOpen(true);
                        }}
                        className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setArchiveTarget(item)}
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-rose-400 hover:border-rose-400/50 cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRestore(item)}
                    className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-3 text-xs font-semibold text-[var(--sw-gold)] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore to Active Menu</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <FoodItemFormModal
        isOpen={formOpen}
        editingItem={editingItem}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSubmitItem={handleSaveFood}
      />

      <ConfirmActionModal
        isOpen={Boolean(archiveTarget)}
        title="Archive Food Item?"
        message={
          archiveTarget
            ? `Archiving "${archiveTarget.name}" removes it from active Waiter menus while preserving all historical order records.`
            : ""
        }
        confirmLabel="Archive Item"
        onConfirm={handleArchiveConfirm}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
