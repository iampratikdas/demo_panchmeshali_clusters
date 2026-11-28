"use client";

import React from "react";
import { motion } from "framer-motion";
import type { TrendingPeriod } from "@/types/waiter";

interface TrendingTabsProps {
  activePeriod: TrendingPeriod;
  onChange: (period: TrendingPeriod) => void;
}

const PERIOD_TABS: { id: TrendingPeriod; label: string }[] = [
  { id: "today", label: "Trending Today" },
  { id: "week", label: "Trending This Week" },
  { id: "month", label: "Trending This Month" },
];

export function TrendingTabs({ activePeriod, onChange }: TrendingTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Trending period"
      className="inline-flex w-full overflow-x-auto rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-1 sm:w-auto"
    >
      {PERIOD_TABS.map((tab) => {
        const isActive = activePeriod === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative min-h-10 flex-1 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-amber-orange-400 sm:flex-initial sm:px-4 sm:text-sm cursor-pointer ${
              isActive
                ? "text-cream-50"
                : "text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="trending-tab-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-orange-500 to-amber-orange-600 shadow-sm"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
