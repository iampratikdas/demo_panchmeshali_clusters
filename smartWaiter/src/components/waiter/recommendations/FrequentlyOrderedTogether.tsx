"use client";

import React from "react";
import { ArrowRight, Link2 } from "lucide-react";
import type { FrequentlyOrderedPair } from "@/types/waiter";

interface FrequentlyOrderedTogetherProps {
  pairs: FrequentlyOrderedPair[];
}

export function FrequentlyOrderedTogether({
  pairs,
}: FrequentlyOrderedTogetherProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Link2 className="h-4 w-4 text-amber-orange-500" aria-hidden="true" />
        <h3 className="text-base font-semibold text-[var(--sw-text)]">
          Frequently Ordered Together
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {pairs.map((pair) => (
          <div
            key={pair.id}
            className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 transition-colors hover:border-[var(--sw-border-gold)]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--sw-text)]">
                <span>{pair.primaryItem}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-amber-orange-500"
                  aria-hidden="true"
                />
                <span className="text-amber-orange-500">
                  {pair.complementaryItem}
                </span>
              </div>

              <span className="shrink-0 rounded-full border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] px-2.5 py-0.5 font-mono text-xs font-bold text-amber-orange-500">
                {pair.pairPercentage}%
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-orange-500 to-gold-400"
                style={{ width: `${pair.pairPercentage}%` }}
              />
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[var(--sw-text-muted)]">
              {pair.explanation}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
