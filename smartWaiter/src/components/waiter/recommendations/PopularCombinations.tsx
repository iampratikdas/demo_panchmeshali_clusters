"use client";

import React from "react";
import { Layers, Sparkles } from "lucide-react";
import type { PopularCombination } from "@/types/waiter";

interface PopularCombinationsProps {
  combinations: PopularCombination[];
  currencySymbol: string;
}

export function PopularCombinations({
  combinations,
  currencySymbol,
}: PopularCombinationsProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Layers className="h-4 w-4 text-amber-orange-500" aria-hidden="true" />
        <h3 className="text-base font-semibold text-[var(--sw-text)]">
          Popular Combinations
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {combinations.map((combo) => (
          <div
            key={combo.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 transition-colors hover:border-[var(--sw-border-gold)]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--sw-gold)]">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  {combo.suggestedLabel}
                </span>
                <span className="rounded-full bg-[var(--sw-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-amber-orange-500">
                  {combo.savingsLabel}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-[var(--sw-text)] sm:text-base">
                  {combo.name}
                </h4>
                <span className="font-mono text-base font-bold text-[var(--sw-text)]">
                  {currencySymbol}
                  {combo.combinedPrice}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {combo.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2 py-1 text-[11px] font-medium text-[var(--sw-text-secondary)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <p className="mt-3 border-t border-[var(--sw-border)] pt-2.5 text-xs leading-relaxed text-[var(--sw-text-muted)]">
              {combo.reason}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
