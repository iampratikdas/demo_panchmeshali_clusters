"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  Smartphone,
  Wallet,
} from "lucide-react";
import {
  CustomerEmptyState,
  CustomerPageHeader,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerPaymentRecord, PaymentMethod } from "@/types/customer";

export function CustomerPaymentsView() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get("orderId") ?? "";

  const service = useMemo(() => getCustomerService(), []);
  const { orders, refreshCustomerData } = useCustomer();

  const [payments, setPayments] = useState<CustomerPaymentRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedPayment, setCompletedPayment] =
    useState<CustomerPaymentRecord | null>(null);

  const unpaidOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== "Cancelled" && o.paymentStatus !== "Successful"
      ),
    [orders]
  );

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      const history = await service.listPayments();
      if (active) setPayments(history);
    });
    return () => {
      active = false;
    };
  }, [orders, service]);

  const activeOrderToPay = useMemo(() => {
    if (selectedOrderId) {
      return unpaidOrders.find((o) => o.id === selectedOrderId) ?? unpaidOrders[0];
    }
    return unpaidOrders[0];
  }, [selectedOrderId, unpaidOrders]);

  const handlePayNow = async () => {
    if (!activeOrderToPay) return;
    setProcessing(true);
    setErrorMsg(null);
    try {
      const record = await service.processMockPayment(
        activeOrderToPay.id,
        method
      );
      setCompletedPayment(record);
      await refreshCustomerData();
      const updatedHistory = await service.listPayments();
      setPayments(updatedHistory);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Simulated payment failed."
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow="Simulated Settlement"
        title="Payments & Receipts"
        description="Complete mock payments for unpaid orders or view digital receipts. No real card numbers or bank credentials are ever collected."
      />

      {/* Explicit Demo Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] p-4 text-xs text-[var(--sw-text)]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-gold)]" />
        <p>
          <strong>Simulated Payment Environment:</strong> Choosing UPI, Demo
          Card, or Cash at Restaurant triggers an instant local mock
          settlement so you can inspect receipts and order status sync cleanly.
        </p>
      </div>

      {completedPayment && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-500">
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            Mock payment {completedPayment.transactionRef} succeeded for{" "}
            {completedPayment.orderId}!
          </span>
          <Link
            href={`/customer/payments/${completedPayment.id}`}
            className="font-bold underline"
          >
            View Receipt &rarr;
          </Link>
        </div>
      )}

      {/* Pending Payment Form */}
      {activeOrderToPay ? (
        <section className="space-y-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
                Settle Pending Order
              </h2>
              <p className="text-xs text-[var(--sw-text-muted)]">
                Select an unpaid order and choose a simulated settlement method.
              </p>
            </div>
            <span className="font-mono text-xl font-bold text-amber-orange-500">
              {formatCurrencyPaise(activeOrderToPay.totalPaise)}
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                Order to Pay
              </label>
              <select
                aria-label="Select unpaid order"
                value={activeOrderToPay.id}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
              >
                {unpaidOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} · {o.tableNumber} · {formatCurrencyPaise(o.totalPaise)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--sw-text-secondary)]">
                Payment Method (Mock)
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "upi", label: "Demo UPI", icon: Smartphone },
                    { id: "card", label: "Demo Card", icon: CreditCard },
                    { id: "cash", label: "Cash / Counter", icon: Wallet },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = method === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMethod(opt.id)}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-amber-orange-500 bg-amber-orange-500 text-charcoal-950"
                          : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-500">{errorMsg}</p>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            isLoading={processing}
            loadingText="Processing Mock Payment..."
            onClick={() => void handlePayNow()}
          >
            <span>
              Confirm Simulated Payment &middot;{" "}
              {formatCurrencyPaise(activeOrderToPay.totalPaise)}
            </span>
          </Button>
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 text-sm text-[var(--sw-text-secondary)]">
          All non-cancelled orders have been settled.
        </div>
      )}

      {/* Payment History */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
          Payment History &amp; Receipts
        </h2>

        {payments.length === 0 ? (
          <CustomerEmptyState
            icon={CreditCard}
            title="No payment records yet"
            description="Complete a mock payment on any placed order to view receipts here."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {payments.map((pay) => (
              <Link
                key={pay.id}
                href={`/customer/payments/${pay.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 transition-colors hover:border-amber-orange-500/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-orange-500">
                      {pay.transactionRef}
                    </span>
                    <CustomerStatusBadge label={pay.status} tone="success" />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[var(--sw-text)]">
                    Order {pay.orderId} &middot; {pay.branchName}
                  </p>
                  <p className="text-[11px] uppercase text-[var(--sw-text-muted)]">
                    {pay.method} &middot;{" "}
                    {new Date(pay.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>

                <span className="font-mono text-base font-bold text-[var(--sw-text)]">
                  {formatCurrencyPaise(pay.amountPaise)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
