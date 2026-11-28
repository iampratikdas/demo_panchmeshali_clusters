"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarRange } from "lucide-react";
import { ManagerStatusBadge } from "@/components/manager/common/ManagerUI";
import type { WaiterAssignment, WaiterStaffProfile } from "@/types/manager";

export function WaiterOverviewWidget({
  waiters,
  assignments,
}: {
  waiters: WaiterStaffProfile[];
  assignments: WaiterAssignment[];
}) {
  return (
    <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarRange
            className="h-4 w-4 text-amber-orange-500"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Waiter Assignment Overview
          </h2>
        </div>
        <Link
          href="/manager/waiter-assignments"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          Schedule{" "}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 space-y-2.5">
        {waiters.map((waiter) => {
          const shift = assignments.find((a) => a.waiterId === waiter.id);
          return (
            <div
              key={waiter.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-cream-50"
                  style={{ backgroundColor: waiter.avatarColor }}
                >
                  {waiter.avatarInitials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--sw-text)]">
                    {waiter.name}
                  </p>
                  <p className="truncate text-xs text-[var(--sw-text-muted)]">
                    {shift
                      ? `${shift.shiftType} (${shift.startTime}–${shift.endTime}) · ${shift.zone}`
                      : waiter.assignedZone}
                  </p>
                </div>
              </div>

              <ManagerStatusBadge
                label={waiter.availabilityStatus}
                tone={
                  waiter.availabilityStatus === "Available"
                    ? "success"
                    : "warning"
                }
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
