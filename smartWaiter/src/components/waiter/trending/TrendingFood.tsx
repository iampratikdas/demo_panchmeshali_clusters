"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getWaiterService } from "@/lib/services/waiter-service";
import { SectionHeader } from "@/components/waiter/common/SectionHeader";
import { LoadingState } from "@/components/waiter/common/LoadingState";
import { EmptyState } from "@/components/waiter/common/EmptyState";
import { FoodCard } from "@/components/waiter/trending/FoodCard";
import { TrendingTabs } from "@/components/waiter/trending/TrendingTabs";
import type { TrendingDish, TrendingPeriod } from "@/types/waiter";

interface TrendingFoodProps {
  currencySymbol: string;
}

export function TrendingFood({ currencySymbol }: TrendingFoodProps) {
  const waiterService = useMemo(() => getWaiterService(), []);
  const [period, setPeriod] = useState<TrendingPeriod>("today");
  const [dishes, setDishes] = useState<TrendingDish[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadDishes = async () => {
      setIsLoading(true);
      const data = await waiterService.getTrendingDishes(period);
      if (!active) return;
      setDishes(data);
      setIsLoading(false);
    };

    void loadDishes();

    return () => {
      active = false;
    };
  }, [period, waiterService]);

  return (
    <section aria-labelledby="trending-heading" className="space-y-5">
      <SectionHeader
        eyebrow="Live Popularity Pulse"
        title="Trending Dishes"
        subtitle="Ranked by verified order frequency so you can recommend guest favorites effortlessly."
        action={<TrendingTabs activePeriod={period} onChange={setPeriod} />}
      />

      {isLoading ? (
        <LoadingState label="Loading trending dishes..." cards={3} />
      ) : dishes.length === 0 ? (
        <EmptyState
          title="No trending dishes available"
          description="Order frequency metrics for this period are currently empty."
        />
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-3">
          {dishes.map((dish) => (
            <FoodCard
              key={`${period}-${dish.id}`}
              dish={dish}
              period={period}
              currencySymbol={currencySymbol}
            />
          ))}
        </div>
      )}
    </section>
  );
}
