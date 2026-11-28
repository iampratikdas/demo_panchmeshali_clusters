"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  Edit3,
  MapPin,
  Phone,
  Plus,
  Users,
  X,
} from "lucide-react";
import {
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { Button } from "@/components/ui/Button";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import {
  getManagerService,
  ManagerDomainError,
} from "@/lib/services/manager-service";
import type { BranchStatus, RestaurantBranch } from "@/types/manager";

export function BranchManagement() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId, switchBranch, refreshBranches } = useBranch();

  const [branches, setBranches] = useState<RestaurantBranch[]>([]);
  const [tableCounts, setTableCounts] = useState<Record<string, number>>({});
  const [waiterCounts, setWaiterCounts] = useState<Record<string, number>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<RestaurantBranch | null>(
    null
  );

  // Form state
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [status, setStatus] = useState<BranchStatus>("active");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBranches = useCallback(async () => {
    const res = await managerService.listAuthorizedBranches();
    setBranches(res.branches);
    setTableCounts(res.tableCounts);
    setWaiterCounts(res.waiterCounts);
  }, [managerService]);

  useEffect(() => {
    void Promise.resolve().then(loadBranches);
    return subscribeSharedStore(() => {
      void loadBranches();
    });
  }, [loadBranches]);

  const openCreateModal = () => {
    setEditingBranch(null);
    setName("");
    setCode("");
    setAddress("");
    setContactNumber("");
    setStatus("active");
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (branch: RestaurantBranch) => {
    setEditingBranch(branch);
    setName(branch.name);
    setCode(branch.code);
    setAddress(branch.address);
    setContactNumber(branch.contactNumber ?? "");
    setStatus(branch.status);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    try {
      if (editingBranch) {
        await managerService.updateBranch(editingBranch.id, {
          name,
          code,
          address,
          contactNumber,
          status,
        });
        setFeedback(`Updated branch "${name}".`);
      } else {
        const created = await managerService.createBranch({
          name,
          code,
          address,
          contactNumber,
          status,
        });
        setFeedback(`Added authorized branch "${created.name}".`);
      }
      setModalOpen(false);
      await refreshBranches();
      await loadBranches();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handleStatusChange = async (
    branch: RestaurantBranch,
    nextStatus: BranchStatus
  ) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      await managerService.updateBranchStatus(branch.id, nextStatus);
      setFeedback(`Updated "${branch.name}" status to ${nextStatus.replace("_", " ")}.`);
      await refreshBranches();
      await loadBranches();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Multi-Branch Operations"
        badge="Authorized Locations Only"
        title="Branch Management"
        subtitle="View and manage authorized restaurant locations. Only branches assigned to your manager profile are accessible."
        actions={
          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Branch</span>
          </Button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-400 sm:text-sm"
        >
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {branches.map((branch) => {
          const isCurrent = branch.id === selectedBranchId;
          return (
            <article
              key={branch.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition-colors ${
                isCurrent
                  ? "border-amber-orange-500/50 bg-[var(--sw-surface-elevated)]"
                  : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] hover:border-[var(--sw-border-gold)]"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] text-[var(--sw-gold)]">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-[var(--sw-text)]">
                          {branch.name}
                        </h2>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-orange-500">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xs text-amber-orange-500">
                        {branch.code}
                        {branch.isDefault ? " · Primary Default" : ""}
                      </p>
                    </div>
                  </div>

                  <ManagerStatusBadge
                    label={branch.status.replace("_", " ")}
                    tone={
                      branch.status === "active"
                        ? "success"
                        : branch.status === "temporarily_closed"
                          ? "warning"
                          : "danger"
                    }
                  />
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[var(--sw-text-muted)]">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-orange-500" aria-hidden="true" />
                    <span>{branch.address}</span>
                  </p>
                  {branch.contactNumber && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{branch.contactNumber}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3 text-xs">
                  <div>
                    <span className="text-[var(--sw-text-muted)]">Tables</span>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[var(--sw-text)]">
                      {tableCounts[branch.id] ?? 0}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--sw-text-muted)]">Waiters</span>
                    <p className="mt-0.5 flex items-center gap-1 font-mono text-sm font-bold text-[var(--sw-text)]">
                      <Users className="h-3.5 w-3.5 text-amber-orange-500" aria-hidden="true" />
                      {waiterCounts[branch.id] ?? 0}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--sw-text-muted)]">Manager</span>
                    <p className="mt-0.5 truncate font-semibold text-[var(--sw-text)]">
                      Restaurant Mgr
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sw-border)] pt-3.5">
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Change status for ${branch.name}`}
                    value={branch.status}
                    onChange={(e) =>
                      handleStatusChange(branch, e.target.value as BranchStatus)
                    }
                    className="min-h-9 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 text-xs font-semibold text-[var(--sw-text)]"
                  >
                    <option value="active">Active</option>
                    <option value="temporarily_closed">
                      Temporarily Closed
                    </option>
                    <option value="inactive">Inactive</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => openEditModal(branch)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)] cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>

                {!isCurrent && (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => switchBranch(branch.id)}
                  >
                    Switch to Branch
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Branch Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="relative z-10 w-full max-w-lg rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--sw-border)] pb-4">
                <div>
                  <h2
                    id="branch-modal-title"
                    className="font-display text-2xl font-semibold text-[var(--sw-text)]"
                  >
                    {editingBranch ? "Edit Branch" : "Add Authorized Branch"}
                  </h2>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    New branches automatically initialize starter dining tables.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                      Branch Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Salt Lake Sector V"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                      Branch Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="e.g. UK-SLK-05"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 font-mono text-sm uppercase text-[var(--sw-text)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address, city, PIN"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                      Contact Number
                    </label>
                    <input
                      type="text"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+91 33 4000 1234"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as BranchStatus)
                      }
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                    >
                      <option value="active">Active</option>
                      <option value="temporarily_closed">
                        Temporarily Closed
                      </option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--sw-border)] pt-4 sm:flex-row sm:justify-end">
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="md">
                    {editingBranch ? "Save Changes" : "Create Branch"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
