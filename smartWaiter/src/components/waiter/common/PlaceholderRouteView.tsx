"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ChefHat, ClipboardList, ClipboardPlus, Sparkles } from "lucide-react";
import { WaiterLayout } from "@/components/waiter/layout/WaiterLayout";

type PlaceholderIcon = "new-order" | "active-orders" | "specials";

interface PlaceholderRouteViewProps {
  icon: PlaceholderIcon;
  eyebrow: string;
  title: string;
  description: string;
  upcomingHighlights: string[];
}

const ICONS: Record<PlaceholderIcon, React.ComponentType<{ className?: string }>> = {
  "new-order": ClipboardPlus,
  "active-orders": ClipboardList,
  specials: ChefHat,
};

export function PlaceholderRouteView({
  icon,
  eyebrow,
  title,
  description,
  upcomingHighlights,
}: PlaceholderRouteViewProps) {
  const Icon = ICONS[icon];

  return (
    <WaiterLayout>
      <div className="mx-auto max-w-3xl space-y-6 py-4">
        <Link
          href="/waiter"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] focus-visible:outline-2 focus-visible:outline-amber-orange-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Waiter Dashboard</span>
        </Link>

        <section className="rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-sm sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-orange-500">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {eyebrow}
              </span>
              <h1 className="mt-0.5 font-display text-3xl font-semibold text-[var(--sw-text)] sm:text-4xl">
                {title}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[var(--sw-text-muted)] sm:text-base">
            {description}
          </p>

          <div className="mt-6 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--sw-gold)]">
              Planned for Next Development Phase
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--sw-text-secondary)]">
              {upcomingHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-orange-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </WaiterLayout>
  );
}
