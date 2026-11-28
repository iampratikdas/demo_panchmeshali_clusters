"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, TicketPercent } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerPageHeader,
  CustomerStatusBadge,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type { CustomerVoucher, VoucherEvaluationResult } from "@/types/customer";

interface VoucherEntry {
  voucher: CustomerVoucher;
  evaluation: VoucherEvaluationResult;
}

export function CustomerVouchersView() {
  const service = useMemo(() => getCustomerService(), []);
  const {
    selectedBranchId,
    appliedVoucherCode,
    applyVoucherCode,
    cartSummary,
  } = useCustomer();

  const [entries, setEntries] = useState<VoucherEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      try {
        const list = await service.listVouchers(selectedBranchId);
        if (active) setEntries(list);
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [cartSummary.subtotalPaise, selectedBranchId, service]);

  const currency = "₹";

  const handleCopy = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow="Demo Promotions"
        title="Vouchers & Offers"
        description="Apply demo promo codes to your cart and preview eligibility rules based on minimum order amount and branch availability."
        actions={
          <Link
            href="/customer/cart"
            className="inline-flex min-h-10 items-center rounded-xl bg-amber-orange-500 px-4 text-xs font-bold text-charcoal-950"
          >
            Go to Cart ({cartSummary.itemCount})
          </Link>
        }
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]" />
        </div>
      ) : entries.length === 0 ? (
        <CustomerEmptyState
          icon={TicketPercent}
          title="No active promo codes"
          description="Check back soon for weekend or festival dining vouchers."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {entries.map(({ voucher, evaluation }) => {
            const isApplied = appliedVoucherCode === voucher.code;
            return (
              <article
                key={voucher.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-amber-orange-500 bg-[var(--sw-accent-soft)] px-3 py-1 font-mono text-sm font-bold text-amber-orange-500">
                      <TicketPercent className="h-4 w-4" />
                      {voucher.code}
                    </span>
                    <CustomerStatusBadge
                      label={
                        evaluation.eligible
                          ? `Saves ${formatCurrencyPaise(evaluation.discountAmountPaise, currency)}`
                          : "Check Eligibility"
                      }
                      tone={evaluation.eligible ? "success" : "gold"}
                    />
                  </div>

                  <h2 className="mt-3 font-serif text-lg font-bold text-[var(--sw-text)]">
                    {voucher.title}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
                    {voucher.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-[var(--sw-text-muted)]">
                    <span>
                      Min order:{" "}
                      {formatCurrencyPaise(voucher.minOrderPaise, currency)}
                    </span>
                    {voucher.maxDiscountPaise && (
                      <span>
                        Max off:{" "}
                        {formatCurrencyPaise(
                          voucher.maxDiscountPaise,
                          currency
                        )}
                      </span>
                    )}
                    <span>
                      Uses: {voucher.usedCountByCustomer}/
                      {voucher.usageLimitPerCustomer}
                    </span>
                  </div>

                  {!evaluation.eligible && evaluation.reason && (
                    <p className="mt-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
                      {evaluation.reason}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--sw-border)] pt-3">
                  <Button
                    type="button"
                    variant={isApplied ? "secondary" : "primary"}
                    size="md"
                    onClick={() =>
                      void applyVoucherCode(isApplied ? "" : voucher.code)
                    }
                  >
                    {isApplied ? "Remove from Cart" : `Apply ${voucher.code}`}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleCopy(voucher.code)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text-secondary)]"
                  >
                    {copiedCode === voucher.code ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
