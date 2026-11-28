"use client";

import React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Flame, Sparkles, TrendingUp } from "lucide-react";
import type { TrendingDish, TrendingPeriod } from "@/types/waiter";

interface FoodCardProps {
  dish: TrendingDish;
  period: TrendingPeriod;
  currencySymbol: string;
}

const PERIOD_UNIT_LABEL: Record<TrendingPeriod, string> = {
  today: "orders today",
  week: "orders this week",
  month: "orders this month",
};

export function FoodCard({ dish, period, currencySymbol }: FoodCardProps) {
  const prefersReduced = useReducedMotion();
  const orderCount = dish.ordersByPeriod[period];
  const rank = dish.rankByPeriod[period];
  const popularityTag = dish.popularityGrowthByPeriod[period];

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -4 }}
      transition={{ duration: 0.22 }}
      className="group flex h-full w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] shadow-sm transition-colors hover:border-[var(--sw-border-gold)] md:w-auto"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--sw-surface-muted)]">
        <Image
          src={dish.image}
          alt={dish.name}
          fill
          sizes="(max-width: 768px) 280px, (max-width: 1200px) 45vw, 360px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 via-charcoal-950/15 to-transparent" />

        {/* Top Badges */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/35 bg-charcoal-950/80 px-2.5 py-1 text-[11px] font-semibold text-cream-50 backdrop-blur-md">
            <Flame className="h-3 w-3 text-amber-orange-400" aria-hidden="true" />
            #{rank}
          </span>

          {dish.recommendationLabel && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-orange-400/35 bg-charcoal-950/80 px-2.5 py-1 text-[10px] font-semibold text-gold-300 backdrop-blur-md">
              <Sparkles className="h-2.5 w-2.5 text-amber-orange-400" aria-hidden="true" />
              {dish.recommendationLabel}
            </span>
          )}
        </div>

        {/* Bottom Veg / Non-Veg + Popularity Growth */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-950/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cream-100 backdrop-blur-md"
            title={dish.dietary === "veg" ? "Vegetarian" : "Non-Vegetarian"}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                dish.dietary === "veg" ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />
            {dish.dietary === "veg" ? "Veg" : "Non-Veg"}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-amber-orange-500/90 px-2.5 py-1 text-[10px] font-semibold text-cream-50">
            <TrendingUp className="h-3 w-3" aria-hidden="true" />
            {popularityTag}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-orange-500">
                {dish.category}
              </p>
              <h3 className="mt-0.5 truncate text-base font-semibold text-[var(--sw-text)]">
                {dish.name}
              </h3>
            </div>
            <span className="shrink-0 font-mono text-base font-bold text-[var(--sw-text)]">
              {currencySymbol}
              {dish.price}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--sw-text-muted)]">
            {dish.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[var(--sw-border)] pt-3 text-xs">
          <span className="font-medium text-[var(--sw-text-secondary)]">
            <strong className="font-semibold text-[var(--sw-text)]">
              {orderCount}
            </strong>{" "}
            {PERIOD_UNIT_LABEL[period]}
          </span>
          <span className="text-[11px] font-medium text-[var(--sw-text-muted)]">
            Spice: {dish.spiceLevel}
          </span>
        </div>
      </div>
    </motion.article>
  );
}
