"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Compass,
  LocateFixed,
  MapPin,
  Search,
  Star,
  Store,
  X,
} from "lucide-react";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";

export function RestaurantBranchModal() {
  const {
    isBranchModalOpen,
    closeBranchModal,
    restaurants,
    branches,
    selectedBranchId,
    selectBranch,
    geolocationStatus,
    geolocationError,
    requestLocation,
    isSwitchingBranch,
  } = useCustomer();

  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState<string>("All");

  const getBranchCity = (address: string, name: string) => {
    const text = `${name} ${address}`.toLowerCase();
    if (text.includes("kolkata") || text.includes("bidhannagar") || text.includes("salt lake") || text.includes("park street")) {
      return "Kolkata";
    }
    if (text.includes("durgapur")) {
      return "Durgapur";
    }
    return "Other";
  };

  const cities = useMemo(() => {
    const unique = Array.from(
      new Set(branches.map((b) => getBranchCity(b.address, b.name)))
    );
    return ["All", ...unique];
  }, [branches]);

  const filteredRestaurants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurants
      .map((restaurant) => {
        const restaurantBranches = branches.filter((b) => {
          if (b.restaurantId !== restaurant.id) return false;
          const city = getBranchCity(b.address, b.name);
          if (selectedCity !== "All" && city !== selectedCity) return false;
          if (!q) return true;
          return (
            restaurant.name.toLowerCase().includes(q) ||
            restaurant.cuisine.toLowerCase().includes(q) ||
            b.name.toLowerCase().includes(q) ||
            b.address.toLowerCase().includes(q) ||
            city.toLowerCase().includes(q)
          );
        });
        return { restaurant, restaurantBranches };
      })
      .filter((entry) => entry.restaurantBranches.length > 0);
  }, [branches, query, restaurants, selectedCity]);

  return (
    <AnimatePresence>
      {isBranchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-branch-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeBranchModal}
            className="fixed inset-0 bg-charcoal-950/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--sw-border)] px-5 py-4 sm:px-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-orange-500">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Restaurant &amp; Branch Discovery
                </span>
                <h2
                  id="customer-branch-modal-title"
                  className="mt-1 font-serif text-xl font-bold text-[var(--sw-text)] sm:text-2xl"
                >
                  Choose where you&apos;re dining today
                </h2>
                <p className="mt-0.5 text-xs text-[var(--sw-text-secondary)] sm:text-sm">
                  Menu availability, branch prices, live festivals, and table
                  status automatically sync to your selected branch.
                </p>
              </div>
              <button
                type="button"
                onClick={closeBranchModal}
                aria-label="Close restaurant branch selector"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] transition-colors hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Geolocation + Search controls */}
            <div className="space-y-3 border-b border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-5 py-3.5 sm:px-6">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sw-text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search restaurant, branch, or city (e.g. Durgapur, Kolkata)..."
                    className="min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] pl-9 pr-3 text-sm text-[var(--sw-text)] placeholder:text-[var(--sw-text-muted)] focus:border-amber-orange-500 focus:outline-none"
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={requestLocation}
                  isLoading={geolocationStatus === "requesting"}
                  loadingText="Locating..."
                >
                  <LocateFixed className="h-4 w-4 text-amber-orange-500" />
                  <span>
                    {geolocationStatus === "granted"
                      ? "Refresh Distance"
                      : "Use My Location"}
                  </span>
                </Button>
              </div>

              {geolocationStatus === "granted" && (
                <p className="text-xs font-medium text-emerald-500">
                  Location detected — branches are sorted with approximate
                  distance in km.
                </p>
              )}
              {geolocationError && (
                <p className="text-xs text-amber-500">{geolocationError}</p>
              )}

              <div className="flex flex-wrap gap-1.5">
                {cities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      selectedCity === city
                        ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                        : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)]"
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {/* Restaurant & Branch List */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              {filteredRestaurants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--sw-border)] p-8 text-center">
                  <Store className="mx-auto h-8 w-8 text-[var(--sw-text-muted)]" />
                  <p className="mt-2 text-sm font-semibold text-[var(--sw-text)]">
                    No matching branches found
                  </p>
                  <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
                    Clear your search or choose &ldquo;All&rdquo; cities above.
                  </p>
                </div>
              ) : (
                filteredRestaurants.map(({ restaurant, restaurantBranches }) => (
                  <section
                    key={restaurant.id}
                    className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sw-border)] pb-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={restaurant.logoImage}
                          alt={restaurant.name}
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif text-base font-bold text-[var(--sw-text)]">
                              {restaurant.name}
                            </h3>
                            {restaurant.isPrimarySharedBrand && (
                              <span className="rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sw-gold)]">
                                Live Kitchen Sync
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--sw-text-muted)]">
                            {restaurant.cuisine} &middot; {restaurant.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 rounded-full bg-[var(--sw-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--sw-text)]">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>{restaurant.rating}</span>
                        <span className="text-[var(--sw-text-muted)]">
                          ({restaurant.reviewCount})
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {restaurantBranches.map((branch) => {
                        const isSelected = branch.id === selectedBranchId;
                        return (
                          <button
                            key={branch.id}
                            type="button"
                            disabled={isSwitchingBranch}
                            onClick={() => void selectBranch(branch.id)}
                            className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                              isSelected
                                ? "border-amber-orange-500 bg-[var(--sw-accent-soft)] ring-1 ring-amber-orange-500/40"
                                : "border-[var(--sw-border)] bg-[var(--sw-surface)] hover:border-amber-orange-500/50"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-bold text-[var(--sw-text)]">
                                  {branch.name}
                                </span>
                                {isSelected && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-orange-500 px-2 py-0.5 text-[10px] font-bold text-charcoal-950">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Active
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 flex items-start gap-1 text-xs text-[var(--sw-text-secondary)]">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-orange-500" />
                                <span>{branch.address}</span>
                              </p>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sw-border)] pt-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 text-[var(--sw-text-muted)]">
                                <Clock className="h-3 w-3" />
                                {branch.openHours}
                              </span>
                              <div className="flex items-center gap-2">
                                {typeof branch.distanceKm === "number" && (
                                  <span className="font-mono font-semibold text-[var(--sw-text)]">
                                    {branch.distanceKm} km
                                  </span>
                                )}
                                <span
                                  className={`rounded-full px-2 py-0.5 font-semibold ${
                                    branch.isOpenNow
                                      ? "bg-emerald-500/15 text-emerald-500"
                                      : "bg-rose-500/15 text-rose-500"
                                  }`}
                                >
                                  {branch.isOpenNow ? "Open" : "Closed"}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
