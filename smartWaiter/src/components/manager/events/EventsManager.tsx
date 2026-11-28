"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Edit3,
  Plus,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { EventFormModal } from "@/components/manager/events/EventFormModal";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { Button } from "@/components/ui/Button";
import {
  getSharedStoreState,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import {
  getManagerService,
  ManagerDomainError,
  type UpsertEventInput,
} from "@/lib/services/manager-service";
import type { EventStatus, RestaurantEvent } from "@/types/manager";

const STATUS_TONE: Record<
  EventStatus,
  "success" | "warning" | "danger" | "info" | "gold" | "neutral"
> = {
  Draft: "neutral",
  Scheduled: "gold",
  Active: "success",
  Completed: "info",
  Cancelled: "danger",
};

export function EventsManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [events, setEvents] = useState<RestaurantEvent[]>([]);
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<RestaurantEvent | null>(
    null
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    if (!selectedBranchId) return;
    const list = await managerService.listEvents(selectedBranchId);
    const state = getSharedStoreState();
    const counts: Record<string, number> = {};
    state.eventMenuItems.forEach((mi) => {
      counts[mi.eventId] = (counts[mi.eventId] ?? 0) + 1;
    });
    setEvents(list);
    setItemCounts(counts);
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadEvents);
    return subscribeSharedStore(() => {
      void loadEvents();
    });
  }, [loadEvents]);

  const handleSave = async (input: UpsertEventInput) => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    if (editingEvent) {
      await managerService.updateEvent(
        selectedBranchId,
        editingEvent.id,
        input
      );
      setFeedback(`Updated event "${input.name}".`);
    } else {
      await managerService.createEvent(selectedBranchId, input);
      setFeedback(`Created event "${input.name}".`);
    }
    setEditingEvent(null);
    await loadEvents();
  };

  const handleStatusChange = async (
    ev: RestaurantEvent,
    nextStatus: EventStatus
  ) => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    try {
      await managerService.updateEventStatus(
        selectedBranchId,
        ev.id,
        nextStatus
      );
      setFeedback(
        `"${ev.name}" is now ${nextStatus}. ${
          nextStatus === "Active"
            ? "Its event menu is now visible in the Waiter App."
            : "Waiters cannot order dishes from non-active events."
        }`
      );
      await loadEvents();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Seasonal & Festival Menus"
        badge="Independent Event Menus"
        title="Food Festival & Event Management"
        subtitle="Create curated food festivals with independent dish pricing. Active events automatically surface their menus in the Waiter App."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Event</span>
          </Button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-4 py-3 text-xs font-medium text-[var(--sw-text)] sm:text-sm"
        >
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {events.map((ev) => (
          <article
            key={ev.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] shadow-sm transition-colors hover:border-[var(--sw-border-gold)]"
          >
            <div>
              <div className="relative aspect-[16/8] w-full bg-[var(--sw-surface-muted)]">
                <Image
                  src={ev.bannerImage}
                  alt={ev.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/85 via-charcoal-950/25 to-transparent" />
                <div className="absolute inset-x-4 top-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-gold-400/35 bg-charcoal-950/80 px-2.5 py-1 text-[11px] font-semibold text-gold-300">
                    {ev.eventType}
                  </span>
                  <ManagerStatusBadge
                    label={ev.status}
                    tone={STATUS_TONE[ev.status]}
                  />
                </div>
                <div className="absolute inset-x-4 bottom-3">
                  <h2 className="font-display text-2xl font-semibold text-cream-50">
                    {ev.name}
                  </h2>
                </div>
              </div>

              <div className="p-5">
                <p className="text-sm leading-relaxed text-[var(--sw-text-muted)]">
                  {ev.description}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-xs sm:grid-cols-3">
                  <div>
                    <span className="flex items-center gap-1 text-[var(--sw-text-muted)]">
                      <Calendar className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
                      Dates
                    </span>
                    <p className="mt-0.5 font-semibold text-[var(--sw-text)]">
                      {ev.startDate} → {ev.endDate}
                    </p>
                  </div>
                  <div>
                    <span className="flex items-center gap-1 text-[var(--sw-text-muted)]">
                      <UtensilsCrossed className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
                      Event Dishes
                    </span>
                    <p className="mt-0.5 font-semibold text-[var(--sw-text)]">
                      {itemCounts[ev.id] ?? 0} curated items
                    </p>
                  </div>
                  <div>
                    <span className="flex items-center gap-1 text-[var(--sw-text-muted)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--sw-gold)]" aria-hidden="true" />
                      Popularity
                    </span>
                    <p className="mt-0.5 font-semibold text-[var(--sw-text)]">
                      {ev.actualPopularity > 0
                        ? `${ev.actualPopularity}% actual`
                        : `${ev.expectedPopularity}% expected`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sw-border)] bg-[var(--sw-surface)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <select
                  aria-label={`Change status for ${ev.name}`}
                  value={ev.status}
                  onChange={(e) =>
                    handleStatusChange(ev, e.target.value as EventStatus)
                  }
                  className="min-h-9 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2.5 text-xs font-semibold text-[var(--sw-text)]"
                >
                  <option value="Draft">Draft</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(ev);
                    setModalOpen(true);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
              </div>

              <Link
                href={`/manager/events/${ev.id}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-amber-orange-500 px-3.5 text-xs font-semibold text-cream-50 hover:bg-amber-orange-600"
              >
                <span>Manage Event Menu</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <EventFormModal
        isOpen={modalOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}
