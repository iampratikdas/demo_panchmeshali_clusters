"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MessageSquareWarning } from "lucide-react";
import {
  CustomerEmptyState,
  CustomerPageHeader,
  CustomerStatusBadge,
  type CustomerTone,
} from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { Button } from "@/components/ui/Button";
import { getCustomerService } from "@/lib/services/customer-service";
import type {
  ComplaintCategory,
  ComplaintStatus,
  CustomerComplaint,
} from "@/types/customer";

const CATEGORIES: ComplaintCategory[] = [
  "Food quality",
  "Wrong food delivered",
  "Delayed preparation",
  "Missing items",
  "Billing/payment",
  "Staff behaviour",
  "Other",
];

function complaintTone(status: ComplaintStatus): CustomerTone {
  switch (status) {
    case "Resolved":
      return "success";
    case "Under Review":
    case "In Progress":
      return "gold";
    case "Rejected":
      return "danger";
    default:
      return "warning";
  }
}

export function CustomerComplaintsView() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get("orderId") ?? "";

  const service = useMemo(() => getCustomerService(), []);
  const { orders, selectedBranchId, refreshCustomerData } = useCustomer();

  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [orderId, setOrderId] = useState(initialOrderId);
  const [foodItemId, setFoodItemId] = useState("");
  const [category, setCategory] = useState<ComplaintCategory>("Food quality");
  const [description, setDescription] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadComplaints = useCallback(async () => {
    const list = await service.listComplaints();
    setComplaints(list);
  }, [service]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      const list = await service.listComplaints();
      if (active) setComplaints(list);
    });
    return () => {
      active = false;
    };
  }, [service]);

  const effectiveOrder = useMemo(() => {
    if (orderId) {
      return orders.find((o) => o.id === orderId) ?? orders[0] ?? null;
    }
    return orders[0] ?? null;
  }, [orderId, orders]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrder) {
      setErrorMsg("Place an order first before reporting an issue.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await service.submitComplaint({
        branchId: effectiveOrder.branchId || selectedBranchId,
        orderId: effectiveOrder.id,
        foodItemId: foodItemId || undefined,
        category,
        description,
        attachmentName: attachmentName.trim() || undefined,
      });
      setDescription("");
      setAttachmentName("");
      setSuccessMsg(`Support ticket ${created.id} submitted to branch manager.`);
      await Promise.all([loadComplaints(), refreshCustomerData()]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not submit complaint."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerPageHeader
        eyebrow="Guest Support"
        title="Complaints & Issue Tracking"
        description="Report an issue linked to any order or dish and track live status updates from the restaurant manager."
      />

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-500">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-500">
          {errorMsg}
        </div>
      )}

      {/* Submit Ticket Form */}
      <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
        <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
          Submit a New Complaint
        </h2>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                Related Order
              </label>
              <select
                aria-label="Select order for complaint"
                value={effectiveOrder?.id ?? ""}
                onChange={(e) => {
                  setOrderId(e.target.value);
                  setFoodItemId("");
                }}
                className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} ({o.tableNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                Specific Dish (Optional)
              </label>
              <select
                aria-label="Select dish for complaint"
                value={foodItemId}
                onChange={(e) => setFoodItemId(e.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
              >
                <option value="">Entire Order / Service</option>
                {(effectiveOrder?.items ?? []).map((item) => (
                  <option key={item.id} value={item.foodItemId}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
                Issue Category
              </label>
              <select
                aria-label="Complaint category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ComplaintCategory)
                }
                className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what went wrong so the manager can resolve it promptly..."
              className="mt-1.5 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-sm text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--sw-text-secondary)]">
              Mock Photo Attachment Label (Optional)
            </label>
            <input
              type="text"
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              placeholder="e.g. dish-photo.jpg"
              className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs text-[var(--sw-text)]"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={submitting}
            loadingText="Submitting Ticket..."
          >
            Submit Complaint
          </Button>
        </form>
      </section>

      {/* Submitted History */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--sw-text)]">
          Your Complaint History ({complaints.length})
        </h2>

        {complaints.length === 0 ? (
          <CustomerEmptyState
            icon={MessageSquareWarning}
            title="No complaints filed"
            description="Any issue you submit will appear here with real-time resolution updates."
          />
        ) : (
          <div className="space-y-3">
            {complaints.map((cmp) => (
              <article
                key={cmp.id}
                className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-orange-500">
                      {cmp.id}
                    </span>
                    <CustomerStatusBadge label={cmp.category} tone="neutral" />
                    <CustomerStatusBadge
                      label={cmp.status}
                      tone={complaintTone(cmp.status)}
                    />
                  </div>
                  <span className="text-xs text-[var(--sw-text-muted)]">
                    Order {cmp.orderId}
                    {cmp.foodName ? ` · ${cmp.foodName}` : ""}
                  </span>
                </div>

                <p className="mt-2 text-sm text-[var(--sw-text)]">
                  {cmp.description}
                </p>

                {cmp.resolutionNote && (
                  <p className="mt-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                    Resolution Note: {cmp.resolutionNote}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
