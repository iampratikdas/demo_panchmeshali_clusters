"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, SlidersHorizontal, UtensilsCrossed } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerFoodCard,
  CustomerLoadingGrid,
  CustomerPageHeader,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerCategorySummary, CustomerFoodItem } from "@/types/customer";

type SortMode = "popular" | "price-asc" | "price-desc" | "rating";
type DietaryFilter = "all" | "veg" | "non-veg";

export function CustomerMenuExplorer({
  initialCategorySlug,
}: {
  initialCategorySlug?: string;
}) {
  const service = useMemo(() => getCustomerService(), []);
  const { selectedBranchId, selectedBranch, refreshCustomerData } =
    useCustomer();

  const [items, setItems] = useState<CustomerFoodItem[]>([]);
  const [categories, setCategories] = useState<CustomerCategorySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [dietary, setDietary] = useState<DietaryFilter>("all");
  const [activeSlug, setActiveSlug] = useState<string>(
    initialCategorySlug ?? "all"
  );
  const [maxPriceRupees, setMaxPriceRupees] = useState<number>(1000);
  const [sortBy, setSortBy] = useState<SortMode>("popular");
  const [addingId, setAddingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const [menuItems, cats] = await Promise.all([
          service.getMenuItems(selectedBranchId),
          service.getCategories(selectedBranchId),
        ]);
        if (!active) return;
        setItems(menuItems);
        setCategories(cats);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedBranchId, service]);

  const activeCategoryName = useMemo(() => {
    if (activeSlug === "all") return null;
    const match = categories.find(
      (c) => c.slug === activeSlug || c.id === activeSlug
    );
    return match?.name ?? null;
  }, [activeSlug, categories]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (dietary !== "all" && item.dietary !== dietary) return false;
      if (activeCategoryName && item.category !== activeCategoryName) {
        return false;
      }
      if (item.pricePaise > maxPriceRupees * 100) return false;
      if (q) {
        const hay = `${item.name} ${item.description} ${item.category} ${item.ingredients.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.pricePaise - b.pricePaise);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.pricePaise - a.pricePaise);
    }
    if (sortBy === "rating") {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return [...list].sort((a, b) => b.ordersToday - a.ordersToday);
  }, [activeCategoryName, dietary, items, maxPriceRupees, search, sortBy]);

  const handleQuickAdd = async (item: CustomerFoodItem) => {
    setAddingId(item.id);
    try {
      await service.addToCart({
        branchId: selectedBranchId,
        foodItemId: item.id,
        quantity: 1,
      });
      await refreshCustomerData();
      setFeedback(`Added "${item.name}" to your cart.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Could not add dish to cart."
      );
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow={selectedBranch?.name ?? "Branch Menu"}
        title={
          activeCategoryName ? `${activeCategoryName} Menu` : "Food Menu Explorer"
        }
        description="Showing only freshly prepared, currently available dishes and branch pricing for your selected kitchen."
        actions={
          initialCategorySlug ? (
            <Link
              href="/customer/menu"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3.5 text-xs font-semibold text-[var(--sw-text)]"
            >
              <ArrowLeft className="h-4 w-4" />
              All Categories
            </Link>
          ) : undefined
        }
      />

      {feedback && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-500">
          <span>{feedback}</span>
          <Link href="/customer/cart" className="font-bold underline">
            View Cart &rarr;
          </Link>
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sw-text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, ingredients, or flavours..."
              className="min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] pl-9 pr-3 text-sm text-[var(--sw-text)] placeholder:text-[var(--sw-text-muted)] focus:border-amber-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 md:col-span-4">
            {(["all", "veg", "non-veg"] as DietaryFilter[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDietary(mode)}
                className={`flex-1 cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                  dietary === mode
                    ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                    : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3">
              <SlidersHorizontal className="h-4 w-4 text-amber-orange-500" />
              <select
                aria-label="Sort menu items"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                className="min-h-10 w-full bg-transparent text-xs font-semibold text-[var(--sw-text)] focus:outline-none"
              >
                <option value="popular">Sort: Popularity</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills & Max Price Slider */}
        <div className="flex flex-col gap-3 border-t border-[var(--sw-border)] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSlug("all")}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${
                activeSlug === "all"
                  ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                  : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
              }`}
            >
              All Categories ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveSlug(cat.slug)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${
                  activeSlug === cat.slug
                    ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                    : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                }`}
              >
                {cat.name} ({cat.itemCount})
              </button>
            ))}
          </div>

          <label className="flex shrink-0 items-center gap-2 text-xs text-[var(--sw-text-secondary)]">
            <span>Max ₹{maxPriceRupees}</span>
            <input
              type="range"
              min={150}
              max={1000}
              step={50}
              value={maxPriceRupees}
              onChange={(e) => setMaxPriceRupees(Number(e.target.value))}
              className="accent-amber-orange-500"
            />
          </label>
        </div>
      </div>

      {loading ? (
        <CustomerLoadingGrid count={6} />
      ) : filteredItems.length === 0 ? (
        <CustomerEmptyState
          icon={UtensilsCrossed}
          title="No available dishes match these filters"
          description="Try raising the max price filter or clearing your search query."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <CustomerFoodCard
              key={item.id}
              item={item}
              currencySymbol="₹"
              onQuickAdd={(target) => void handleQuickAdd(target)}
              addingId={addingId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
