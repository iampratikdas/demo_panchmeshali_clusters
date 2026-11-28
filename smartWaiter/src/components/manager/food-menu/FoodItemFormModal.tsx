"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { UtensilsCrossed, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FOOD_CATEGORIES } from "@/lib/mock/manager-data";
import type { UpsertFoodInput } from "@/lib/services/manager-service";
import type {
  DietaryPreference,
  FoodAvailability,
  FoodCategory,
  FoodItem,
  SpiceLevel,
} from "@/types/manager";

interface FoodFormValues {
  name: string;
  description: string;
  category: FoodCategory;
  priceRupees: string;
  image: string;
  dietary: DietaryPreference;
  ingredientsText: string;
  prepTimeMinutes: string;
  spiceLevel: SpiceLevel;
  customizationsText: string;
  availability: FoodAvailability;
}

const IMAGE_PRESETS = [
  { label: "Chef's Plated Main", value: "/images/hero-dish.jpg" },
  { label: "Chicken Biryani", value: "/images/dishes/chicken-biryani.jpg" },
  { label: "Paneer Tikka", value: "/images/dishes/paneer-tikka.jpg" },
  { label: "Margherita Pizza", value: "/images/dishes/margherita-pizza.jpg" },
  { label: "Butter Chicken", value: "/images/dishes/butter-chicken.jpg" },
  { label: "Alfredo Pasta", value: "/images/trending-pasta.jpg" },
  { label: "Chocolate Brownie", value: "/images/dishes/chocolate-brownie.jpg" },
  { label: "Artisan Appetizer", value: "/images/signature-appetizer.jpg" },
];

interface FoodItemFormModalProps {
  isOpen: boolean;
  editingItem: FoodItem | null;
  onClose: () => void;
  onSubmitItem: (input: UpsertFoodInput) => Promise<void>;
}

export function FoodItemFormModal({
  isOpen,
  editingItem,
  onClose,
  onSubmitItem,
}: FoodItemFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FoodFormValues>({
    defaultValues: {
      name: "",
      description: "",
      category: "Signature Mains",
      priceRupees: "",
      image: "/images/hero-dish.jpg",
      dietary: "veg",
      ingredientsText: "",
      prepTimeMinutes: "15",
      spiceLevel: "Medium",
      customizationsText: "",
      availability: "available",
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      reset({
        name: editingItem.name,
        description: editingItem.description,
        category: editingItem.category,
        priceRupees: String(editingItem.pricePaise / 100),
        image: editingItem.image,
        dietary: editingItem.dietary,
        ingredientsText: editingItem.ingredients.join(", "),
        prepTimeMinutes: String(editingItem.prepTimeMinutes),
        spiceLevel: editingItem.spiceLevel,
        customizationsText: editingItem.customizationOptions.join(", "),
        availability: editingItem.availability,
      });
    } else {
      reset({
        name: "",
        description: "",
        category: "Signature Mains",
        priceRupees: "",
        image: "/images/hero-dish.jpg",
        dietary: "veg",
        ingredientsText: "",
        prepTimeMinutes: "15",
        spiceLevel: "Medium",
        customizationsText: "",
        availability: "available",
      });
    }
  }, [isOpen, editingItem, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isOpen, onClose]);

  const onFormSubmit = async (values: FoodFormValues) => {
    const pricePaise = Math.round(Number(values.priceRupees) * 100);
    await onSubmitItem({
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category,
      pricePaise,
      image: values.image.trim() || "/images/hero-dish.jpg",
      dietary: values.dietary,
      ingredients: values.ingredientsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      prepTimeMinutes: Number(values.prepTimeMinutes) || 12,
      spiceLevel: values.spiceLevel,
      customizationOptions: values.customizationsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      availability: values.availability,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="food-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="relative z-10 max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--sw-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500">
                  <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="food-modal-title"
                    className="font-display text-2xl font-semibold text-[var(--sw-text)]"
                  >
                    {editingItem ? `Edit ${editingItem.name}` : "Add Food Item"}
                  </h2>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    Changes automatically synchronize with Waiter terminals.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close food item form"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] hover:text-[var(--sw-text)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit(onFormSubmit)}
              className="mt-5 space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Food Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Truffle Mushroom Risotto"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("name", {
                      required: "Food name is mandatory.",
                    })}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-amber-orange-500">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Category *
                  </label>
                  <select
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("category", {
                      required: "Category is mandatory.",
                    })}
                  >
                    {FOOD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Description (max 280 chars)
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe flavor profile, cooking style, and key garnish..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                  {...register("description", {
                    maxLength: {
                      value: 280,
                      message: "Description must be 280 characters or fewer.",
                    },
                  })}
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-amber-orange-500">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    placeholder="320"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("priceRupees", {
                      required: "Price is required.",
                      validate: (val) =>
                        Number(val) > 0 || "Price must be greater than zero.",
                    })}
                  />
                  {errors.priceRupees && (
                    <p className="mt-1 text-xs text-amber-orange-500">
                      {errors.priceRupees.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Dietary
                  </label>
                  <select
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("dietary")}
                  >
                    <option value="veg">Vegetarian</option>
                    <option value="non-veg">Non-Vegetarian</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Prep Time (mins)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("prepTimeMinutes")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Spice Level
                  </label>
                  <select
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("spiceLevel")}
                  >
                    <option value="Mild">Mild</option>
                    <option value="Medium">Medium</option>
                    <option value="Rich">Rich</option>
                    <option value="Hot">Hot</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Availability
                  </label>
                  <select
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("availability")}
                  >
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                    <option value="disabled">Temporarily Disabled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Ingredients (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="Paneer, Hung Curd, Kashmiri Chili, Mint"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                  {...register("ingredientsText")}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Customization Options (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="Low Oil, Extra Cheese, Mild Spice"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                  {...register("customizationsText")}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Food Image (Optional URL or Preset)
                </label>
                <input
                  type="text"
                  placeholder="/images/hero-dish.jpg"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                  {...register("image")}
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setValue("image", preset.value)}
                      className="rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 py-1 text-[11px] text-[var(--sw-text-muted)] hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--sw-border)] pt-4 sm:flex-row sm:justify-end">
                <Button variant="secondary" size="md" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  loadingText="Saving..."
                >
                  {editingItem ? "Save Changes" : "Add to Restaurant Menu"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
