"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flame,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import {
  CustomerEmptyState,
  CustomerStatusBadge,
  DietaryDot,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type {
  CustomerAddonOption,
  CustomerCombinationCard,
  CustomerFoodItem,
  FoodReview,
} from "@/types/customer";

export function CustomerFoodDetail({ foodId }: { foodId: string }) {
  const router = useRouter();
  const service = useMemo(() => getCustomerService(), []);
  const { selectedBranchId, selectedBranch, refreshCustomerData } =
    useCustomer();

  const [item, setItem] = useState<CustomerFoodItem | null>(null);
  const [addons, setAddons] = useState<CustomerAddonOption[]>([]);
  const [reviews, setReviews] = useState<FoodReview[]>([]);
  const [combinations, setCombinations] = useState<CustomerCombinationCard[]>(
    []
  );
  const [canReviewOrderId, setCanReviewOrderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedCustomizations, setSelectedCustomizations] = useState<
    string[]
  >([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [preparationNote, setPreparationNote] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedSuccess, setAddedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const detail = await service.getFoodDetail(selectedBranchId, foodId);
        if (!active) return;
        if (!detail) {
          setItem(null);
        } else {
          setItem(detail.item);
          setAddons(detail.addons);
          setReviews(detail.reviews);
          setCombinations(detail.combinations);
          setCanReviewOrderId(detail.canReviewOrderId);
        }
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [foodId, selectedBranchId, service]);

  const toggleCustomization = (opt: string) => {
    setSelectedCustomizations((prev) =>
      prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
    );
  };

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (loading) {
    return (
      <div className="h-96 animate-pulse rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
    );
  }

  if (!item) {
    return (
      <CustomerEmptyState
        icon={UtensilsCrossed}
        title="Dish unavailable at this branch"
        description="This dish is either unavailable or not offered at the currently selected branch."
        action={
          <Link
            href="/customer/menu"
            className="rounded-xl bg-amber-orange-500 px-4 py-2 text-sm font-semibold text-charcoal-950"
          >
            Back to Branch Menu
          </Link>
        }
      />
    );
  }

  const currency = "₹";
  const selectedAddonsTotalPaise = addons
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + a.pricePaise, 0);
  const lineTotalPaise =
    (item.pricePaise + selectedAddonsTotalPaise) * quantity;

  const handleAddToCart = async () => {
    setIsAdding(true);
    setErrorMsg(null);
    setAddedSuccess(false);
    try {
      await service.addToCart({
        branchId: selectedBranchId,
        foodItemId: item.id,
        quantity,
        selectedCustomizations,
        selectedAddonIds,
        preparationNote: preparationNote.trim() || undefined,
      });
      await refreshCustomerData();
      setAddedSuccess(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to add dish to cart."
      );
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/customer/menu"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sw-text-secondary)] hover:text-amber-orange-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Menu
        </Link>
        <CustomerStatusBadge label={selectedBranch?.name ?? ""} tone="gold" />
      </div>

      {/* Main Dish Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={item.name}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sw-text-muted)]">
              Key Ingredients
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {item.ingredients.map((ing) => (
                <span
                  key={ing}
                  className="rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 py-1 text-xs text-[var(--sw-text-secondary)]"
                >
                  {ing}
                </span>
              ))}
            </div>
          </div>

          {combinations.length > 0 && (
            <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sw-text-muted)]">
                Pairs Well With
              </h2>
              <div className="mt-2.5 space-y-2">
                {combinations.map((combo) => (
                  <div
                    key={combo.id}
                    className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-[var(--sw-text)]">
                      <span>{combo.name}</span>
                      <span className="text-emerald-500">
                        {combo.savingsLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[var(--sw-text-muted)]">
                      {combo.items.join(" + ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Configuration & Customization Column */}
        <div className="space-y-5 rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 sm:p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DietaryDot dietary={item.dietary} />
              <CustomerStatusBadge label={item.category} tone="orange" />
              <CustomerStatusBadge
                label={`${item.spiceLevel} Spice`}
                tone="neutral"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-serif text-2xl font-bold text-[var(--sw-text)] sm:text-3xl">
                {item.name}
              </h1>
              <span className="font-mono text-2xl font-bold text-amber-orange-500">
                {formatCurrencyPaise(item.pricePaise, currency)}
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-[var(--sw-text-secondary)]">
              {item.description}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--sw-text-muted)]">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--sw-text)]">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {item.rating.toFixed(1)} ({item.reviewCount} ratings)
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Prep time ~{item.prepTimeMinutes} mins
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-amber-orange-500" />
                {item.ordersToday} ordered today
              </span>
            </div>
          </div>

          {/* Supported Dish Customizations */}
          {item.customizationOptions.length > 0 && (
            <div className="border-t border-[var(--sw-border)] pt-4">
              <h2 className="text-sm font-bold text-[var(--sw-text)]">
                Customizations for This Dish
              </h2>
              <p className="text-xs text-[var(--sw-text-muted)]">
                Select chef modifications supported for {item.name}.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {item.customizationOptions.map((opt) => {
                  const selected = selectedCustomizations.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleCustomization(opt)}
                      className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                          : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:border-amber-orange-500/40"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Add-ons */}
          {addons.length > 0 && (
            <div className="border-t border-[var(--sw-border)] pt-4">
              <h2 className="text-sm font-bold text-[var(--sw-text)]">
                Optional Sides &amp; Add-ons
              </h2>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {addons.map((addon) => {
                  const active = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-left text-xs transition-colors ${
                        active
                          ? "border-amber-orange-500 bg-[var(--sw-accent-soft)]"
                          : "border-[var(--sw-border)] bg-[var(--sw-surface)]"
                      }`}
                    >
                      <span className="font-semibold text-[var(--sw-text)]">
                        {addon.name}
                      </span>
                      <span className="font-mono font-bold text-amber-orange-500">
                        +{formatCurrencyPaise(addon.pricePaise, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Special Kitchen Note */}
          <div className="border-t border-[var(--sw-border)] pt-4">
            <label className="block text-sm font-bold text-[var(--sw-text)]">
              Kitchen Note (Optional)
            </label>
            <input
              type="text"
              value={preparationNote}
              onChange={(e) => setPreparationNote(e.target.value)}
              placeholder="e.g. No peanuts, extra lime wedge, serve hot..."
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)] placeholder:text-[var(--sw-text-muted)] focus:border-amber-orange-500 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {errorMsg}
            </p>
          )}

          {addedSuccess && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-500">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Added {quantity}&times; {item.name} to your cart!
              </span>
              <button
                type="button"
                onClick={() => router.push("/customer/cart")}
                className="cursor-pointer font-bold underline"
              >
                Review Cart &amp; Checkout &rarr;
              </button>
            </div>
          )}

          {/* Quantity & Add CTA */}
          <div className="flex flex-col gap-3 border-t border-[var(--sw-border)] pt-4 sm:flex-row sm:items-center">
            <div className="inline-flex items-center justify-between rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2 py-1 sm:w-36">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--sw-surface-muted)]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono text-sm font-bold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--sw-surface-muted)]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isAdding}
              loadingText="Adding to Cart..."
              onClick={() => void handleAddToCart()}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                Add to Cart &middot; {formatCurrencyPaise(lineTotalPaise, currency)}
              </span>
            </Button>
          </div>
        </div>
      </div>

      {/* Verified Customer Reviews Preview */}
      <section className="space-y-4 rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
              Verified Guest Reviews ({reviews.length})
            </h2>
            <p className="text-xs text-[var(--sw-text-muted)]">
              Only guests who ordered &amp; received this dish can post a review.
            </p>
          </div>
          {canReviewOrderId ? (
            <Link
              href={`/customer/reviews?foodId=${item.id}`}
              className="rounded-xl bg-amber-orange-500 px-3.5 py-2 text-xs font-bold text-charcoal-950"
            >
              Write Your Review
            </Link>
          ) : (
            <Link
              href="/customer/reviews"
              className="text-xs font-semibold text-amber-orange-500 hover:underline"
            >
              Manage Reviews &rarr;
            </Link>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-[var(--sw-text-muted)]">
            No written reviews for this dish yet.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--sw-text)]">
                    {rev.customerDisplayName}
                  </span>
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400" />
                    <span>{rev.rating}/5</span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--sw-text-secondary)]">
                  {rev.comment}
                </p>
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
                  Verified Purchase &middot; {rev.orderId}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
