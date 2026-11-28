"use client";

import React, { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { UpsertEventInput } from "@/lib/services/manager-service";
import type { EventStatus, EventType, RestaurantEvent } from "@/types/manager";

interface EventFormValues {
  name: string;
  description: string;
  bannerImage: string;
  eventType: EventType;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  branch: string;
  status: EventStatus;
  expectedPopularity: string;
}

export function EventFormModal({
  isOpen,
  editingEvent,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  editingEvent: RestaurantEvent | null;
  onClose: () => void;
  onSave: (input: UpsertEventInput) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    defaultValues: {
      name: "",
      description: "",
      bannerImage: "/images/hero-dish.jpg",
      eventType: "Regional Festival",
      startDate: "2026-12-01",
      endDate: "2026-12-07",
      startTime: "12:00",
      endTime: "23:00",
      branch: "Durgapur",
      status: "Scheduled",
      expectedPopularity: "85",
    },
  });

  const startDateWatch = useWatch({ control, name: "startDate" });

  useEffect(() => {
    if (!isOpen) return;
    if (editingEvent) {
      reset({
        name: editingEvent.name,
        description: editingEvent.description,
        bannerImage: editingEvent.bannerImage,
        eventType: editingEvent.eventType,
        startDate: editingEvent.startDate,
        endDate: editingEvent.endDate,
        startTime: editingEvent.startTime,
        endTime: editingEvent.endTime,
        branch: editingEvent.branch,
        status: editingEvent.status,
        expectedPopularity: String(editingEvent.expectedPopularity),
      });
    } else {
      reset({
        name: "",
        description: "",
        bannerImage: "/images/hero-dish.jpg",
        eventType: "Regional Festival",
        startDate: "2026-12-01",
        endDate: "2026-12-07",
        startTime: "12:00",
        endTime: "23:00",
        branch: "Durgapur",
        status: "Scheduled",
        expectedPopularity: "85",
      });
    }
  }, [isOpen, editingEvent, reset]);

  const onSubmit = async (values: EventFormValues) => {
    await onSave({
      name: values.name.trim(),
      description: values.description.trim(),
      bannerImage: values.bannerImage.trim() || "/images/hero-dish.jpg",
      eventType: values.eventType,
      startDate: values.startDate,
      endDate: values.endDate,
      startTime: values.startTime,
      endTime: values.endTime,
      branch: values.branch.trim() || "Durgapur",
      status: values.status,
      expectedPopularity: Number(values.expectedPopularity) || 80,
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
          aria-labelledby="event-modal-title"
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
            className="relative z-10 max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--sw-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="event-modal-title"
                    className="font-display text-2xl font-semibold text-[var(--sw-text)]"
                  >
                    {editingEvent ? "Edit Festival / Event" : "Create Festival / Event"}
                  </h2>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    Active events expose their independent menu to Waiter terminals.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close event modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Durga Puja Special Menu"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("name", { required: "Event name is required." })}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-amber-orange-500">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Event Type
                  </label>
                  <select
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("eventType")}
                  >
                    <option value="Regional Festival">Regional Festival</option>
                    <option value="Seasonal Menu">Seasonal Menu</option>
                    <option value="Weekend Special">Weekend Special</option>
                    <option value="Chef Tasting">Chef Tasting</option>
                    <option value="Cultural Celebration">Cultural Celebration</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Description *
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe the festival highlights and culinary focus..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                  {...register("description", {
                    required: "Description is required.",
                  })}
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-amber-orange-500">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("startDate", {
                      required: "Start date is required.",
                    })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    End Date *
                  </label>
                  <input
                    type="date"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
                    {...register("endDate", {
                      required: "End date is required.",
                      validate: (val) =>
                        val >= startDateWatch ||
                        "End date must not be earlier than start date.",
                    })}
                  />
                  {errors.endDate && (
                    <p className="mt-1 text-xs text-amber-orange-500">
                      {errors.endDate.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Start Time
                  </label>
                  <input
                    type="time"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)]"
                    {...register("startTime")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    End Time
                  </label>
                  <input
                    type="time"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)]"
                    {...register("endTime")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Status
                  </label>
                  <select
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)]"
                    {...register("status")}
                  >
                    <option value="Draft">Draft (Hidden)</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Branch
                  </label>
                  <input
                    type="text"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)]"
                    {...register("branch")}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Expected Popularity (%)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)]"
                    {...register("expectedPopularity")}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Banner Image URL
                </label>
                <input
                  type="text"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 text-sm text-[var(--sw-text)]"
                  {...register("bannerImage")}
                />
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
                >
                  {editingEvent ? "Update Event" : "Create Event"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
