"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Users } from "lucide-react";
import {
  ManagerEmptyState,
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import { getManagerService } from "@/lib/services/manager-service";
import type { CustomerProfile, ManagerOrder } from "@/types/manager";

type CustomerFilter =
  | "dining"
  | "all"
  | "recent"
  | "high-spending"
  | "frequent";

export function CustomersManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [filter, setFilter] = useState<CustomerFilter>("dining");
  const [search, setSearch] = useState("");

  const loadCustomers = useCallback(async () => {
    if (!selectedBranchId) return;
    const res = await managerService.listCustomersAndDining(selectedBranchId);
    setCustomers(res.customers);
    setOrders(res.orders);
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadCustomers);
    return subscribeSharedStore(() => {
      void loadCustomers();
    });
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    let list = [...customers];

    switch (filter) {
      case "dining":
        list = list.filter((c) => c.isCurrentlyDining);
        break;
      case "recent":
        list = list.sort(
          (a, b) =>
            new Date(b.lastVisitAt).getTime() -
            new Date(a.lastVisitAt).getTime()
        );
        break;
      case "high-spending":
        list = list.sort(
          (a, b) => b.totalSpendingPaise - a.totalSpendingPaise
        );
        break;
      case "frequent":
        list = list.sort((a, b) => b.totalVisits - a.totalVisits);
        break;
      case "all":
      default:
        break;
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.maskedPhone.toLowerCase().includes(q)
      );
    }

    return list;
  }, [customers, filter, search]);

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Guest Directory & Floor Presence"
        badge="Privacy-Masked Contacts"
        title="Currently Dining & Customers"
        subtitle="Inspect live table dining sessions, filter top guests, and open individual food consumption analytics."
      />

      {/* Search & Filters */}
      <div className="space-y-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sw-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, customer ID, or masked phone..."
            className="min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] pl-10 pr-4 text-sm text-[var(--sw-text)] placeholder:text-[var(--sw-text-muted)] focus:border-amber-orange-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "dining", label: "Currently Dining" },
              { id: "all", label: "All Customers" },
              { id: "recent", label: "Recently Visited" },
              { id: "high-spending", label: "High Spending" },
              { id: "frequent", label: "Most Frequent Customers" },
            ] as { id: CustomerFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  active
                    ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                    : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <ManagerEmptyState
          icon={Users}
          title="No matching customers"
          description="Try switching filters or adjusting your search criteria."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((customer) => {
            const activeOrder = orders.find(
              (o) => o.customerId === customer.id
            );
            return (
              <article
                key={customer.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 shadow-sm transition-colors hover:border-[var(--sw-border-gold)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-cream-50"
                        style={{ backgroundColor: customer.avatarColor }}
                      >
                        {customer.avatarInitials}
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-[var(--sw-text)]">
                          {customer.name}
                        </h2>
                        <p className="font-mono text-xs text-[var(--sw-text-muted)]">
                          {customer.id} · {customer.maskedPhone}
                        </p>
                      </div>
                    </div>

                    <ManagerStatusBadge
                      label={
                        customer.isCurrentlyDining
                          ? "Currently Dining"
                          : "Past Patron"
                      }
                      tone={customer.isCurrentlyDining ? "success" : "neutral"}
                    />
                  </div>

                  {activeOrder && (
                    <div className="mt-4 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--sw-text)]">
                          {activeOrder.tableNumber} · Order{" "}
                          <span className="font-mono text-amber-orange-500">
                            {activeOrder.id}
                          </span>
                        </span>
                        <ManagerStatusBadge
                          label={activeOrder.status}
                          tone="gold"
                        />
                      </div>

                      <p className="mt-1.5 text-[var(--sw-text-muted)]">
                        Waiter:{" "}
                        <strong className="text-[var(--sw-text-secondary)]">
                          {activeOrder.waiterName}
                        </strong>{" "}
                        · Started{" "}
                        {new Date(activeOrder.createdAt).toLocaleTimeString(
                          "en-IN",
                          { hour: "2-digit", minute: "2-digit" }
                        )}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeOrder.items.map((it) => (
                          <span
                            key={it.id}
                            className="rounded-md border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2 py-0.5 text-[11px] text-[var(--sw-text-secondary)]"
                          >
                            {it.quantity}× {it.name}
                          </span>
                        ))}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[var(--sw-border)] pt-2 font-mono text-sm font-bold text-[var(--sw-text)]">
                        <span>Current Total</span>
                        <span>
                          {formatCurrencyPaise(activeOrder.totalPaise)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sw-border)] pt-3 text-xs">
                  <div className="flex gap-4 text-[var(--sw-text-muted)]">
                    <span>
                      <strong className="text-[var(--sw-text)]">
                        {customer.totalVisits}
                      </strong>{" "}
                      visits
                    </span>
                    <span>
                      Total:{" "}
                      <strong className="font-mono text-[var(--sw-text)]">
                        {formatCurrencyPaise(customer.totalSpendingPaise)}
                      </strong>
                    </span>
                  </div>

                  <Link
                    href={`/manager/customers/${customer.id}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-amber-orange-500 px-3 text-xs font-semibold text-cream-50 hover:bg-amber-orange-600"
                  >
                    <span>Profile &amp; Analytics</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
