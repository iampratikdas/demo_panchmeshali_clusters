"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Printer, Receipt } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerPaymentRecord } from "@/types/customer";
import type { ManagerOrder } from "@/types/manager";

export function PaymentReceiptView({ paymentId }: { paymentId: string }) {
  const service = useMemo(() => getCustomerService(), []);

  const [payment, setPayment] = useState<CustomerPaymentRecord | null>(null);
  const [order, setOrder] = useState<ManagerOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const pay = await service.getPaymentById(paymentId);
        if (!active) return;
        setPayment(pay);
        if (pay) {
          const ord = await service.getOrderById(pay.orderId);
          if (active) setOrder(ord);
        }
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [paymentId, service]);

  if (loading) {
    return (
      <div className="h-72 animate-pulse rounded-3xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
    );
  }

  if (!payment) {
    return (
      <CustomerEmptyState
        icon={Receipt}
        title="Receipt not found"
        description="That payment reference does not exist in your local history."
        action={
          <Link
            href="/customer/payments"
            className="rounded-xl bg-amber-orange-500 px-4 py-2 text-xs font-bold text-charcoal-950"
          >
            Back to Payments
          </Link>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/customer/payments"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sw-text-secondary)] hover:text-amber-orange-500"
        >
          <ArrowLeft className="h-4 w-4" />
          All Payments
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-xs font-semibold text-[var(--sw-text)]"
        >
          <Printer className="h-4 w-4" />
          Print Receipt
        </button>
      </div>

      <article className="rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sw-border)] pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-500">
              <CheckCircle2 className="h-4 w-4" />
              Simulated Payment Receipt
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[var(--sw-text)]">
              {payment.restaurantName}
            </h1>
            <p className="text-xs text-[var(--sw-text-muted)]">
              {payment.branchName} &middot; Ref: {payment.transactionRef}
            </p>
          </div>

          <CustomerStatusBadge label={payment.status} tone="success" />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-[var(--sw-text-muted)]">Order Reference</dt>
            <dd className="mt-0.5 font-mono font-bold text-amber-orange-500">
              <Link href={`/customer/orders/${payment.orderId}`} className="underline">
                {payment.orderId}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-[var(--sw-text-muted)]">Method</dt>
            <dd className="mt-0.5 font-semibold uppercase text-[var(--sw-text)]">
              {payment.method} (Mock)
            </dd>
          </div>
          <div>
            <dt className="text-[var(--sw-text-muted)]">Paid At</dt>
            <dd className="mt-0.5 font-semibold text-[var(--sw-text)]">
              {new Date(payment.paidAt ?? payment.createdAt).toLocaleString(
                "en-IN"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--sw-text-muted)]">Amount Settled</dt>
            <dd className="mt-0.5 font-mono text-base font-bold text-[var(--sw-text)]">
              {formatCurrencyPaise(payment.amountPaise)}
            </dd>
          </div>
        </dl>

        {order && (
          <div className="mt-5 border-t border-[var(--sw-border)] pt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sw-text-muted)]">
              Itemized Order Summary
            </h2>
            <div className="mt-2 space-y-1.5 text-xs">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span className="text-[var(--sw-text-secondary)]">
                    {item.quantity}&times; {item.name}
                  </span>
                  <span className="font-mono font-semibold text-[var(--sw-text)]">
                    {formatCurrencyPaise(item.unitPricePaise * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
