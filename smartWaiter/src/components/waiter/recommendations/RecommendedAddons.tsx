"use client";

import React, { useState } from "react";
import { Check, Plus, Sparkles } from "lucide-react";
import type { RecommendedAddon } from "@/types/waiter";

interface RecommendedAddonsProps {
  addons: RecommendedAddon[];
  currencySymbol: string;
}

export function RecommendedAddons({
  addons,
  currencySymbol,
}: RecommendedAddonsProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleAddon = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedTotal = addons
    .filter((addon) => selectedIds.includes(addon.id))
    .reduce((sum, addon) => sum + addon.additionalPrice, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles
            className="h-4 w-4 text-amber-orange-500"
            aria-hidden="true"
          />
          <h3 className="text-base font-semibold text-[var(--sw-text)]">
            Recommended Add-ons
          </h3>
        </div>

        {selectedIds.length > 0 && (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] px-3 py-1 text-xs font-semibold text-amber-orange-500"
          >
            {selectedIds.length} staged for preview (+{currencySymbol}
            {selectedTotal})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {addons.map((addon) => {
          const isAdded = selectedIds.includes(addon.id);
          return (
            <div
              key={addon.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                isAdded
                  ? "border-amber-orange-500/50 bg-[var(--sw-accent-soft)]"
                  : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] hover:border-[var(--sw-border-gold)]"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                      {addon.category}
                    </span>
                    <h4 className="mt-0.5 text-sm font-semibold text-[var(--sw-text)]">
                      {addon.name}
                    </h4>
                  </div>

                  <span className="font-mono text-sm font-bold text-[var(--sw-text)]">
                    +{currencySymbol}
                    {addon.additionalPrice}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[var(--sw-text-muted)]">
                  {addon.reason}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleAddon(addon.id)}
                aria-pressed={isAdded}
                className={`mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer ${
                  isAdded
                    ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                    : "border-[var(--sw-border-gold)] bg-[var(--sw-surface)] text-[var(--sw-text)] hover:border-amber-orange-500 hover:text-amber-orange-500"
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Added to Suggestion Preview</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
