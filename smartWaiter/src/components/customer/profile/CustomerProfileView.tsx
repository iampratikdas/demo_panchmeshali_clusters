"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { CheckCircle2, Info, Save, UserCircle2 } from "lucide-react";
import {
  CustomerPageHeader,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerSelfProfile } from "@/types/customer";
import type { FoodCategory, SpiceLevel } from "@/types/manager";

const ALL_CATEGORIES: FoodCategory[] = [
  "Signature Mains",
  "Tandoor Starters",
  "Wood-Fired",
  "Rich Curries",
  "Artisan Pasta",
  "Desserts",
  "Beverages",
];

interface ProfileFormValues {
  name: string;
  email: string;
  phone: string;
  dietaryPreference: CustomerSelfProfile["dietaryPreference"];
  spicePreference: SpiceLevel;
  allergiesText: string;
}

export function CustomerProfileView() {
  const service = useMemo(() => getCustomerService(), []);
  const { profile, refreshCustomerData } = useCustomer();

  const [favoriteCategoriesDraft, setFavoriteCategoriesDraft] = useState<
    FoodCategory[] | null
  >(null);
  const favoriteCategories =
    favoriteCategoriesDraft ?? profile?.favoriteCategories ?? [];
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const formValues = useMemo<ProfileFormValues>(
    () => ({
      name: profile?.name ?? "",
      email: profile?.email ?? "",
      phone: profile?.phone ?? "",
      dietaryPreference: profile?.dietaryPreference ?? "both",
      spicePreference: profile?.spicePreference ?? "Medium",
      allergiesText: profile?.voluntaryAllergies.join(", ") ?? "",
    }),
    [profile]
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    values: formValues,
  });

  const toggleFavoriteCategory = (cat: FoodCategory) => {
    setFavoriteCategoriesDraft((prev) => {
      const base = prev ?? profile?.favoriteCategories ?? [];
      return base.includes(cat) ? base.filter((c) => c !== cat) : [...base, cat];
    });
  };

  const onSubmit = async (values: ProfileFormValues) => {
    setSaving(true);
    setSavedNotice(null);
    try {
      const allergies = values.allergiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await service.updateProfile({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        dietaryPreference: values.dietaryPreference,
        spicePreference: values.spicePreference,
        favoriteCategories,
        voluntaryAllergies: allergies,
      });
      await refreshCustomerData();
      setSavedNotice(
        "Dining profile updated! Personalized recommendations now reflect your saved preferences."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow="Personalization"
        title="Customer Profile & Preferences"
        description="Manage your contact details, dietary choices, spice tolerance, favorite cuisines, and voluntary allergy notes."
      />

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-500">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="space-y-6 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 sm:p-6"
      >
        <div className="flex items-center gap-3 border-b border-[var(--sw-border)] pb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-orange-500/15 font-serif text-lg font-bold text-amber-orange-500">
            {profile?.avatarInitials ?? <UserCircle2 className="h-6 w-6" />}
          </div>
          <div>
            <p className="font-serif text-lg font-bold text-[var(--sw-text)]">
              {profile?.name ?? "Customer Profile"}
            </p>
            <CustomerStatusBadge
              label="Synced with Smart Waiter Guest Records"
              tone="gold"
            />
          </div>
        </div>

        {/* Contact Info */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Full Name
            </label>
            <input
              type="text"
              {...register("name", { required: "Name is required" })}
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-500">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Email Address
            </label>
            <input
              type="email"
              {...register("email", { required: "Email is required" })}
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Phone Number
            </label>
            <input
              type="tel"
              {...register("phone", { required: "Phone is required" })}
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            />
          </div>
        </div>

        {/* Dietary & Spice Preferences */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Dietary Preference
            </label>
            <select
              {...register("dietaryPreference")}
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            >
              <option value="both">Both Veg &amp; Non-Veg</option>
              <option value="veg">Strictly Vegetarian</option>
              <option value="non-veg">Non-Vegetarian Preferred</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Preferred Spice Level
            </label>
            <select
              {...register("spicePreference")}
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            >
              <option value="Mild">Mild</option>
              <option value="Medium">Medium</option>
              <option value="Hot">Hot / Spicy</option>
            </select>
          </div>
        </div>

        {/* Favorite Categories */}
        <div>
          <p className="text-xs font-semibold text-[var(--sw-text-secondary)]">
            Favorite Food Categories
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const selected = favoriteCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleFavoriteCategory(cat)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                      : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Voluntary Allergies with Non-Medical Disclaimer */}
        <div>
          <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
            Voluntary Allergy / Ingredient Notes (comma-separated)
          </label>
          <input
            type="text"
            {...register("allergiesText")}
            placeholder="e.g. Peanuts, Shellfish, Sesame"
            className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
          />
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[var(--sw-text-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-orange-500" />
            <span>
              Non-medical preference note only: saved allergy tags guide menu
              notes, not medical screening. Always inform your server directly
              before dining if you have a food allergy.
            </span>
          </p>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={saving}
          loadingText="Saving Profile..."
        >
          <Save className="h-4 w-4" />
          <span>Save Profile &amp; Preferences</span>
        </Button>
      </form>
    </div>
  );
}
