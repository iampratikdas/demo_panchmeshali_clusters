"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Check, Info, SlidersHorizontal, Sparkles } from "lucide-react";
import { getWaiterService } from "@/lib/services/waiter-service";
import { EmptyState } from "@/components/waiter/common/EmptyState";
import type {
  CustomerPreferenceId,
  CustomerPreferenceOption,
  PreferenceRecommendationItem,
} from "@/types/waiter";

interface CustomerPreferencesProps {
  options: CustomerPreferenceOption[];
  currencySymbol: string;
}

export function CustomerPreferences({
  options,
  currencySymbol,
}: CustomerPreferencesProps) {
  const waiterService = useMemo(() => getWaiterService(), []);
  const [selected, setSelected] = useState<CustomerPreferenceId[]>([
    "vegetarian",
    "non-spicy",
  ]);
  const [recommendations, setRecommendations] = useState<
    PreferenceRecommendationItem[]
  >([]);

  useEffect(() => {
    let active = true;

    const loadRecommendations = async () => {
      const results =
        await waiterService.getPreferenceRecommendations(selected);
      if (!active) return;
      setRecommendations(results);
    };

    void loadRecommendations();

    return () => {
      active = false;
    };
  }, [selected, waiterService]);

  const togglePreference = (id: CustomerPreferenceId) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal
              className="h-4 w-4 text-amber-orange-500"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold text-[var(--sw-text)]">
              Customer Preference-Based Suggestions
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--sw-gold)]">
              Demo Recommendation Engine
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--sw-text-muted)] sm:text-sm">
            Select guest dietary or dining preferences below to preview how
            Smart Waiter tailors tableside dish recommendations using mock data.
          </p>
        </div>

        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => setSelected([])}
            className="self-start rounded-lg border border-[var(--sw-border)] px-2.5 py-1 text-xs font-medium text-[var(--sw-text-muted)] transition-colors hover:text-[var(--sw-text)] cursor-pointer"
          >
            Clear selection
          </button>
        )}
      </div>

      {/* Preference Selector Chips */}
      <div
        role="group"
        aria-label="Demo customer preferences"
        className="mt-4 flex flex-wrap gap-2"
      >
        {options.map((opt) => {
          const isActive = selected.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => togglePreference(opt.id)}
              aria-pressed={isActive}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer ${
                isActive
                  ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50 shadow-sm"
                  : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)]"
              }`}
            >
              {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Matching Dishes */}
      <div className="mt-5">
        {selected.length === 0 ? (
          <EmptyState
            title="Select one or more guest preferences"
            description="Choose preferences like vegetarian, mild spice, or budget-friendly to preview curated dish suggestions."
          />
        ) : recommendations.length === 0 ? (
          <EmptyState
            title="No exact matches for this combination"
            description="Try removing one constraint to broaden the demo dish recommendations."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((item) => (
              <div
                key={item.dishId}
                className="flex items-center gap-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 transition-colors hover:border-[var(--sw-border-gold)]"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--sw-border)]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="truncate text-sm font-semibold text-[var(--sw-text)]">
                      {item.name}
                    </h4>
                    <span className="shrink-0 font-mono text-xs font-bold text-amber-orange-500">
                      {currencySymbol}
                      {item.price}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--sw-text-muted)]">
                    {item.category} ·{" "}
                    {item.dietary === "veg" ? "Veg" : "Non-Veg"}
                  </p>
                  <p className="mt-1 flex items-center gap-1 truncate text-[11px] font-medium text-[var(--sw-gold)]">
                    <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.matchReason}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-[var(--sw-text-muted)]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[var(--sw-gold)]" aria-hidden="true" />
        <span>
          Simulated AI-powered recommendation preview using curated mock service
          rules.
        </span>
      </p>
    </div>
  );
}
