"use client";

import React from "react";
import { CheckCircle2, Clock, Flame } from "lucide-react";
import { SectionHeader } from "@/components/waiter/common/SectionHeader";
import { StatCard } from "@/components/waiter/common/StatCard";
import type { OrderSummaryStats } from "@/types/waiter";

interface OrderSummaryProps {
  stats: OrderSummaryStats;
}

export function OrderSummary({ stats }: OrderSummaryProps) {
  return (
    <section aria-labelledby="order-summary-heading" className="space-y-4">
      <SectionHeader
        eyebrow="Shift Operations"
        title="Order Summary"
        subtitle="Real-time snapshot of your tableside orders and Manager App handoffs."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Orders"
          value={stats.activeOrders}
          hint={`Avg. kitchen prep ~${stats.avgPrepMinutes} mins`}
          icon={Flame}
          tone="orange"
          statusLabel="In Progress"
        />

        <StatCard
          label="Awaiting Manager Confirmation"
          value={stats.awaitingManagerConfirmation}
          hint="Submitted tickets pending manager accept"
          icon={Clock}
          tone="gold"
          statusLabel="Pending Sync"
        />

        <StatCard
          label="Recently Submitted"
          value={stats.recentlySubmitted}
          hint="Orders dispatched during this shift"
          icon={CheckCircle2}
          tone="neutral"
          statusLabel="Shift Total"
        />
      </div>
    </section>
  );
}
