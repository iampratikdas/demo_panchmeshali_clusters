"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Edit3, ShieldCheck, Star } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerPageHeader,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { getCustomerService } from "@/lib/services/customer-service";
import type { FoodReview } from "@/types/customer";

interface ReviewableDish {
  foodItemId: string;
  foodName: string;
  orderId: string;
  branchId: string;
}

export function CustomerReviewsView() {
  const searchParams = useSearchParams();
  const initialFoodId = searchParams.get("foodId") ?? "";

  const service = useMemo(() => getCustomerService(), []);
  const { orders, profile, selectedBranchId, refreshCustomerData } =
    useCustomer();

  const [reviews, setReviews] = useState<FoodReview[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedPairKey, setSelectedPairKey] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  const refreshReviews = useCallback(async () => {
    setLoading(true);
    try {
      const list = await service.listReviews();
      setReviews(list);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const list = await service.listReviews();
        if (active) setReviews(list);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [service]);

  const reviewableDishes = useMemo<ReviewableDish[]>(() => {
    const entries: ReviewableDish[] = [];
    const seen = new Set<string>();

    orders.forEach((order) => {
      if (order.status !== "Served" && order.status !== "Completed") return;
      order.items.forEach((item) => {
        const key = `${order.id}::${item.foodItemId}`;
        if (!seen.has(key)) {
          seen.add(key);
          entries.push({
            foodItemId: item.foodItemId,
            foodName: item.name,
            orderId: order.id,
            branchId: order.branchId,
          });
        }
      });
    });

    return entries;
  }, [orders]);

  const resolvedPairKey = useMemo(() => {
    if (reviewableDishes.length === 0) return "";
    if (
      selectedPairKey &&
      reviewableDishes.some(
        (d) => `${d.orderId}::${d.foodItemId}` === selectedPairKey
      )
    ) {
      return selectedPairKey;
    }
    if (initialFoodId) {
      const match = reviewableDishes.find(
        (d) => d.foodItemId === initialFoodId
      );
      if (match) return `${match.orderId}::${match.foodItemId}`;
    }
    return `${reviewableDishes[0].orderId}::${reviewableDishes[0].foodItemId}`;
  }, [initialFoodId, reviewableDishes, selectedPairKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = reviewableDishes.find(
      (d) => `${d.orderId}::${d.foodItemId}` === resolvedPairKey
    );
    if (!target) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await service.submitReview({
        branchId: target.branchId || selectedBranchId,
        foodItemId: target.foodItemId,
        orderId: target.orderId,
        rating,
        comment,
      });
      setComment("");
      setRating(5);
      setSuccessMsg(`Verified review published for ${target.foodName}!`);
      await Promise.all([refreshReviews(), refreshCustomerData()]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not submit review."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (reviewId: string) => {
    setErrorMsg(null);
    try {
      await service.updateReview(reviewId, editRating, editComment);
      setEditingId(null);
      setSuccessMsg("Your review was updated.");
      await refreshReviews();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not update review."
      );
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow="Verified Purchase Feedback"
        title="Dish Ratings & Reviews"
        description="Only verified dishes from Served or Completed orders can be reviewed, ensuring trusted recommendations for every guest."
      />

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-500">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-500">
          {errorMsg}
        </div>
      )}

      {/* Verified Review Submission Form */}
      <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
            Write a Verified Dish Review
          </h2>
        </div>

        {reviewableDishes.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--sw-text-muted)]">
            You don&apos;t have any Served or Completed orders eligible for
            review yet. Once an order is marked Served or Completed, its dishes
            unlock here automatically.
          </p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                  Verified Ordered Dish
                </label>
                <select
                  aria-label="Select verified dish to review"
                  value={resolvedPairKey}
                  onChange={(e) => setSelectedPairKey(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
                >
                  {reviewableDishes.map((d) => (
                    <option
                      key={`${d.orderId}::${d.foodItemId}`}
                      value={`${d.orderId}::${d.foodItemId}`}
                    >
                      {d.foodName} (Order {d.orderId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--sw-text-secondary)]">
                  Star Rating
                </p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} stars`}
                      onClick={() => setRating(star)}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)]"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-[var(--sw-text-muted)]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                Your Review
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share taste, portion size, spice balance, or presentation..."
                className="mt-1.5 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={submitting}
              loadingText="Publishing Review..."
            >
              Submit Verified Review
            </Button>
          </form>
        )}
      </section>

      {/* Review List */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
          Community Reviews ({reviews.length})
        </h2>

        {loading ? (
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
        ) : reviews.length === 0 ? (
          <CustomerEmptyState
            icon={Star}
            title="No reviews published yet"
            description="Reviews from completed dining experiences appear here."
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => {
              const isOwn = profile?.id === rev.customerId;
              const isEditing = editingId === rev.id;

              return (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-base font-bold text-[var(--sw-text)]">
                          {rev.foodName}
                        </span>
                        <CustomerStatusBadge
                          label="Verified Purchase"
                          tone="success"
                        />
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--sw-text-muted)]">
                        By {rev.customerDisplayName} &middot; Order {rev.orderId}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {rev.rating}/5
                      </span>
                      {isOwn && !isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(rev.id);
                            setEditRating(rev.rating);
                            setEditComment(rev.comment);
                          }}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--sw-border)] px-2.5 text-xs font-semibold text-[var(--sw-text-secondary)]"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="mt-3 space-y-2.5 border-t border-[var(--sw-border)] pt-3">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setEditRating(s)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--sw-border)]"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                s <= editRating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-[var(--sw-text-muted)]"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-2.5 text-xs text-[var(--sw-text)]"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="md"
                          onClick={() => void handleSaveEdit(rev.id)}
                        >
                          Save Changes
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="md"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--sw-text-secondary)]">
                      {rev.comment}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
