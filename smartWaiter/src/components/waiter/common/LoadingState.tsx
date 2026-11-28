"use client";

import React from "react";

interface LoadingStateProps {
  label?: string;
  cards?: number;
}

export function LoadingState({
  label = "Loading floor workspace...",
  cards = 3,
}: LoadingStateProps) {
  return (
    <div className="space-y-4" role="status" aria-label={label}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5"
          >
            <div className="h-9 w-9 rounded-xl bg-[var(--sw-surface-muted)]" />
            <div className="mt-4 h-3 w-28 rounded bg-[var(--sw-surface-muted)]" />
            <div className="mt-2 h-7 w-16 rounded bg-[var(--sw-surface-muted)]" />
          </div>
        ))}
      </div>
      <p className="sr-only">{label}</p>
    </div>
  );
}
