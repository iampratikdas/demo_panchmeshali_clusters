"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Flame } from "lucide-react";
import { ManagerStatusBadge } from "@/components/manager/common/ManagerUI";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import type { FoodItem } from "@/types/manager";

export function TrendingMenuWidget({
  items,
  currencySymbol,
}: {
  items: FoodItem[];
  currencySymbol: string;
}) {
  return (
    <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-amber-orange-500" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[var(--sw-text)]">
            Trending Food Items
          </h2>
        </div>
        <Link
          href="/manager/food-menu"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-orange-500 hover:underline"
        >
          Food Menu <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 space-y-2.5">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-2.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-5 text-center font-mono text-xs font-bold text-amber-orange-500">
                #{idx + 1}
              </span>
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--sw-border)]">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--sw-text)]">
                  {item.name}
                </p>
                <p className="text-xs text-[var(--sw-text-muted)]">
                  {item.ordersToday} orders today ·{" "}
                  {formatCurrencyPaise(item.pricePaise, currencySymbol)}
                </p>
              </div>
            </div>

            <ManagerStatusBadge
              label={item.availability === "available" ? "Available" : "Paused"}
              tone={item.availability === "available" ? "success" : "danger"}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
