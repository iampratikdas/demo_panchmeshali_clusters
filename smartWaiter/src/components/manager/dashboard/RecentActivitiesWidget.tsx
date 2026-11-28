"use client";

import React from "react";
import { Activity } from "lucide-react";
import type { ManagerActivity } from "@/types/manager";

export function RecentActivitiesWidget({
  activities,
}: {
  activities: ManagerActivity[];
}) {
  return (
    <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Activity
          className="h-4 w-4 text-amber-orange-500"
          aria-hidden="true"
        />
        <h2 className="text-base font-semibold text-[var(--sw-text)]">
          Recent Manager Activities
        </h2>
      </div>

      <div className="mt-4 space-y-3">
        {activities.slice(0, 5).map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2.5"
          >
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-orange-500" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--sw-text)]">
                  {item.action}
                </p>
                <span className="text-[10px] text-[var(--sw-text-muted)]">
                  {new Date(item.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--sw-text-muted)]">
                {item.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
