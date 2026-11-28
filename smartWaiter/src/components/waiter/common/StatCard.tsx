"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "orange" | "gold" | "neutral";
  statusLabel?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  statusLabel,
}: StatCardProps) {
  const prefersReduced = useReducedMotion();

  const toneClasses =
    tone === "orange"
      ? "border-amber-orange-500/30 bg-[var(--sw-accent-soft)] text-amber-orange-500"
      : tone === "gold"
        ? "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]"
        : "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-secondary)]";

  return (
    <motion.div
      whileHover={prefersReduced ? undefined : { y: -2 }}
      transition={{ duration: 0.2 }}
      className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm transition-colors hover:border-[var(--sw-border-gold)]"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${toneClasses}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>

        {statusLabel && (
          <span className="rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--sw-text-muted)]">
            {statusLabel}
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--sw-text-muted)]">
          {label}
        </p>
        <p className="mt-1.5 text-3xl font-bold tracking-tight text-[var(--sw-text)]">
          {value}
        </p>
        <p className="mt-1 text-xs text-[var(--sw-text-muted)]">{hint}</p>
      </div>
    </motion.div>
  );
}
