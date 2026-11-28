"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ManagerPageHeader({
  eyebrow,
  title,
  subtitle,
  badge,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-[var(--sw-border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {(eyebrow || badge) && (
          <div className="flex flex-wrap items-center gap-2">
            {eyebrow && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-orange-500">
                {eyebrow}
              </span>
            )}
            {badge && (
              <span className="rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--sw-gold)]">
                {badge}
              </span>
            )}
          </div>
        )}
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[var(--sw-text)] sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 max-w-2xl text-sm text-[var(--sw-text-muted)]">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

export function ManagerStatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  subtext: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "orange" | "gold" | "emerald" | "neutral";
}) {
  const prefersReduced = useReducedMotion();

  const iconTone =
    tone === "orange"
      ? "border-amber-orange-500/30 bg-[var(--sw-accent-soft)] text-amber-orange-500"
      : tone === "gold"
        ? "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]"
        : tone === "emerald"
          ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-500"
          : "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-secondary)]";

  return (
    <motion.div
      whileHover={prefersReduced ? undefined : { y: -2 }}
      transition={{ duration: 0.18 }}
      className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm transition-colors hover:border-[var(--sw-border-gold)]"
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${iconTone}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-xs font-medium uppercase tracking-wider text-[var(--sw-text-muted)]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--sw-text)] sm:text-3xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-[var(--sw-text-muted)]">{subtext}</p>
    </motion.div>
  );
}

export function ManagerStatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "success" | "warning" | "danger" | "info" | "gold" | "neutral";
}) {
  const classes: Record<typeof tone, string> = {
    success: "border-emerald-500/35 bg-emerald-500/12 text-emerald-500",
    warning:
      "border-amber-orange-500/35 bg-amber-orange-500/12 text-amber-orange-500",
    danger: "border-rose-500/35 bg-rose-500/12 text-rose-400",
    info: "border-sky-500/35 bg-sky-500/12 text-sky-400",
    gold: "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]",
    neutral:
      "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-muted)]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${classes[tone]}`}
    >
      {label}
    </span>
  );
}

export function ManagerEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--sw-border-gold)] bg-[var(--sw-surface)] px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-amber-orange-500">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-base font-semibold text-[var(--sw-text)]">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--sw-text-muted)] sm:text-sm">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmActionModal({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
  isBusy = false,
}: {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isBusy?: boolean;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2
                  id="confirm-modal-title"
                  className="font-display text-xl font-semibold text-[var(--sw-text)]"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close confirmation"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sw-border)] text-[var(--sw-text-muted)] hover:text-[var(--sw-text)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[var(--sw-text-muted)]">
              {message}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button variant="secondary" size="md" onClick={onCancel}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={onConfirm}
                isLoading={isBusy}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
