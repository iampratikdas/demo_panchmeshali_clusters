"use client";

import React from "react";
import Link from "next/link";
import { Clock, Flame, Plus, Sparkles, Star } from "lucide-react";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import type { CustomerFoodItem } from "@/types/customer";
import type { DietaryPreference } from "@/types/manager";

export function DietaryDot({ dietary }: { dietary: DietaryPreference }) {
  const isVeg = dietary === "veg";
  return (
    <span
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      aria-label={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
        isVeg
          ? "border-emerald-500 bg-emerald-500/10"
          : "border-rose-500 bg-rose-500/10"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isVeg ? "bg-emerald-500" : "bg-rose-500"
        }`}
      />
    </span>
  );
}

export type CustomerTone =
  | "neutral"
  | "orange"
  | "gold"
  | "success"
  | "warning"
  | "danger"
  | "info";

const TONE_MAP: Record<CustomerTone, string> = {
  neutral:
    "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-secondary)]",
  orange:
    "border-amber-orange-500/35 bg-amber-orange-500/12 text-amber-orange-500",
  gold: "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]",
  success: "border-emerald-500/35 bg-emerald-500/12 text-emerald-500",
  warning: "border-amber-500/35 bg-amber-500/12 text-amber-500",
  danger: "border-rose-500/35 bg-rose-500/12 text-rose-500",
  info: "border-sky-500/35 bg-sky-500/12 text-sky-500",
};

export function CustomerStatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: CustomerTone;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${TONE_MAP[tone]}`}
    >
      {label}
    </span>
  );
}

export function CustomerPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-orange-500">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {eyebrow}
        </span>
        <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--sw-text)] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--sw-text-secondary)]">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function CustomerSectionHeading({
  title,
  subtitle,
  href,
  linkLabel = "View all",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="font-serif text-lg font-bold tracking-tight text-[var(--sw-text)] sm:text-xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--sw-text-muted)] sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="shrink-0 text-xs font-semibold text-amber-orange-500 transition-colors hover:underline sm:text-sm"
        >
          {linkLabel} &rarr;
        </Link>
      )}
    </div>
  );
}

export function CustomerFoodCard({
  item,
  currencySymbol = "₹",
  badgeLabel,
  onQuickAdd,
  addingId,
}: {
  item: CustomerFoodItem;
  currencySymbol?: string;
  badgeLabel?: string;
  onQuickAdd?: (item: CustomerFoodItem) => void;
  addingId?: string | null;
}) {
  const isAdding = addingId === item.id;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-orange-500/45 hover:shadow-md">
      <Link
        href={
          item.isEventItem && item.eventId
            ? `/customer/events/${item.eventId}`
            : `/customer/menu/${item.id}`
        }
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[var(--sw-surface-muted)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {badgeLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-orange-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal-950 shadow">
              <Flame className="h-3 w-3" aria-hidden="true" />
              {badgeLabel}
            </span>
          )}
          <span className="rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
            {item.category}
          </span>
        </div>
        <div className="absolute bottom-2.5 right-3 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Star
            className="h-3 w-3 fill-amber-400 text-amber-400"
            aria-hidden="true"
          />
          <span>{item.rating.toFixed(1)}</span>
          <span className="text-white/70">({item.reviewCount})</span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <DietaryDot dietary={item.dietary} />
            <Link
              href={
                item.isEventItem && item.eventId
                  ? `/customer/events/${item.eventId}`
                  : `/customer/menu/${item.id}`
              }
              className="truncate font-serif text-base font-bold text-[var(--sw-text)] hover:text-amber-orange-500"
            >
              {item.name}
            </Link>
          </div>
          <span className="shrink-0 font-mono text-sm font-bold text-amber-orange-500">
            {formatCurrencyPaise(item.pricePaise, currencySymbol)}
          </span>
        </div>

        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-[var(--sw-text-secondary)]">
          {item.description}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--sw-border)] pt-3">
          <div className="flex items-center gap-2 text-[11px] text-[var(--sw-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {item.prepTimeMinutes} min
            </span>
            <span>&middot;</span>
            <span>{item.spiceLevel}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {!item.isEventItem && (
              <Link
                href={`/customer/menu/${item.id}`}
                className="inline-flex min-h-8 items-center rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 text-xs font-semibold text-[var(--sw-text-secondary)] transition-colors hover:border-amber-orange-500/45 hover:text-[var(--sw-text)]"
              >
                Customize
              </Link>
            )}
            {onQuickAdd && (
              <button
                type="button"
                disabled={isAdding}
                onClick={() => onQuickAdd(item)}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg bg-amber-orange-500 px-3 text-xs font-semibold text-charcoal-950 transition-colors hover:bg-amber-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAdding ? "Adding..." : "Add"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function CustomerEmptyState({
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
    <div className="rounded-2xl border border-dashed border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-6 py-12 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-accent-soft)] text-amber-orange-500">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-serif text-lg font-bold text-[var(--sw-text)]">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--sw-text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function CustomerLoadingGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-72 animate-pulse rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]"
        />
      ))}
    </div>
  );
}
