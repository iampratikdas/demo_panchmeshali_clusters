"use client";

import React from "react";
import { SectionHeader } from "@/components/waiter/common/SectionHeader";
import { PopularCombinations } from "@/components/waiter/recommendations/PopularCombinations";
import { FrequentlyOrderedTogether } from "@/components/waiter/recommendations/FrequentlyOrderedTogether";
import { RecommendedAddons } from "@/components/waiter/recommendations/RecommendedAddons";
import { CustomerPreferences } from "@/components/waiter/recommendations/CustomerPreferences";
import type {
  CustomerPreferenceOption,
  FrequentlyOrderedPair,
  PopularCombination,
  RecommendedAddon,
} from "@/types/waiter";

interface SmartSuggestionsProps {
  combinations: PopularCombination[];
  frequentlyTogether: FrequentlyOrderedPair[];
  addons: RecommendedAddon[];
  preferenceOptions: CustomerPreferenceOption[];
  currencySymbol: string;
}

export function SmartSuggestions({
  combinations,
  frequentlyTogether,
  addons,
  preferenceOptions,
  currencySymbol,
}: SmartSuggestionsProps) {
  return (
    <section aria-labelledby="smart-suggestions-heading" className="space-y-7">
      <SectionHeader
        eyebrow="Intelligent Floor Companion"
        badge="AI Demo · Mock Data"
        title="Smart Suggestions"
        subtitle="Curated combinations, pairing probabilities, high-value add-ons, and guest preference matches designed to elevate hospitality."
      />

      <PopularCombinations
        combinations={combinations}
        currencySymbol={currencySymbol}
      />

      <FrequentlyOrderedTogether pairs={frequentlyTogether} />

      <RecommendedAddons addons={addons} currencySymbol={currencySymbol} />

      <CustomerPreferences
        options={preferenceOptions}
        currencySymbol={currencySymbol}
      />
    </section>
  );
}
