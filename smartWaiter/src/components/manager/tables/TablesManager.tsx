"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  Armchair,
  Clock,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import {
  ConfirmActionModal,
  ManagerEmptyState,
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { TableFormModal } from "@/components/manager/tables/TableFormModal";
import { Button } from "@/components/ui/Button";
import {
  formatCurrencyPaise,
  subscribeSharedStore,
} from "@/lib/mock/shared-store";
import {
  getManagerService,
  ManagerDomainError,
  type UpsertTableInput,
} from "@/lib/services/manager-service";
import type {
  RestaurantTable,
  TableOverviewItem,
  TableStatus,
} from "@/types/manager";

type ViewMode = "floor" | "list" | "archived";

const TABLE_STATUS_META: Record<
  TableStatus,
  {
    label: string;
    dot: string;
    cardBorder: string;
    badge: "success" | "warning" | "info" | "neutral" | "danger";
  }
> = {
  available: {
    label: "Available",
    dot: "bg-emerald-500",
    cardBorder: "border-emerald-500/40 bg-emerald-500/8",
    badge: "success",
  },
  occupied: {
    label: "Occupied",
    dot: "bg-amber-orange-500",
    cardBorder: "border-amber-orange-500/45 bg-amber-orange-500/10",
    badge: "warning",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-sky-500",
    cardBorder: "border-sky-500/40 bg-sky-500/10",
    badge: "info",
  },
  cleaning: {
    label: "Cleaning",
    dot: "bg-zinc-400",
    cardBorder: "border-zinc-500/35 bg-zinc-500/10",
    badge: "neutral",
  },
  out_of_service: {
    label: "Out of Service",
    dot: "bg-rose-500",
    cardBorder: "border-rose-500/40 bg-rose-500/10",
    badge: "danger",
  },
};

export function TablesManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranch, selectedBranchId } = useBranch();

  const [viewMode, setViewMode] = useState<ViewMode>("floor");
  const [statusFilter, setStatusFilter] = useState<"all" | TableStatus>("all");
  const [overview, setOverview] = useState<TableOverviewItem[]>([]);
  const [archivedTables, setArchivedTables] = useState<RestaurantTable[]>([]);
  const [selectedDetail, setSelectedDetail] =
    useState<TableOverviewItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(
    null
  );
  const [archiveTarget, setArchiveTarget] = useState<RestaurantTable | null>(
    null
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTables = useCallback(async () => {
    if (!selectedBranchId) return;
    const [ov, allTables] = await Promise.all([
      managerService.getTableOverview(selectedBranchId),
      managerService.listTables(selectedBranchId, true),
    ]);
    setOverview(ov);
    setArchivedTables(allTables.filter((t) => t.isArchived));
    setSelectedDetail((prev) =>
      prev ? ov.find((item) => item.table.id === prev.table.id) ?? null : null
    );
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadTables);
    return subscribeSharedStore(() => {
      void loadTables();
    });
  }, [loadTables]);

  const filteredOverview =
    statusFilter === "all"
      ? overview
      : overview.filter((item) => item.table.status === statusFilter);

  const handleSaveTable = async (
    input: UpsertTableInput,
    existingId?: string
  ) => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    if (existingId) {
      await managerService.updateTable(selectedBranchId, existingId, input);
      setFeedback(`Updated table ${input.tableNumber}.`);
    } else {
      await managerService.createTable(selectedBranchId, input);
      setFeedback(
        `Added table ${input.tableNumber} to ${selectedBranch?.name ?? "branch"} (now available in Waiter App).`
      );
    }
    setEditingTable(null);
    await loadTables();
  };

  const handleStatusChange = async (
    table: RestaurantTable,
    nextStatus: TableStatus
  ) => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    setFeedback(null);
    try {
      await managerService.updateTableStatus(
        selectedBranchId,
        table.id,
        nextStatus
      );
      setFeedback(
        `Table ${table.tableNumber} status updated to ${TABLE_STATUS_META[nextStatus].label} (synced with Waiter App).`
      );
      await loadTables();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget || !selectedBranchId) return;
    setErrorMsg(null);
    setFeedback(null);
    try {
      await managerService.archiveTable(selectedBranchId, archiveTarget.id);
      setFeedback(
        `Archived table ${archiveTarget.tableNumber}. Removed from Waiter new-order table selection.`
      );
      setArchiveTarget(null);
      setSelectedDetail(null);
      await loadTables();
    } catch (err) {
      setArchiveTarget(null);
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handleRestore = async (table: RestaurantTable) => {
    if (!selectedBranchId) return;
    await managerService.restoreTable(selectedBranchId, table.id);
    setFeedback(`Restored table ${table.tableNumber} as Available.`);
    await loadTables();
  };

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow={`${selectedBranch?.name ?? "Branch"} Floor Plan`}
        badge="Synced With Waiter App"
        title="Restaurant Table Management"
        subtitle="Manage branch seating capacity, inspect occupied sessions, update table readiness, and archive unused tables safely."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setEditingTable(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Table</span>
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

      {/* View Switcher & Status Legend */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-1">
            <button
              type="button"
              onClick={() => setViewMode("floor")}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                viewMode === "floor"
                  ? "bg-amber-orange-500 text-cream-50"
                  : "text-[var(--sw-text-muted)]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Visual Floor</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                viewMode === "list"
                  ? "bg-amber-orange-500 text-cream-50"
                  : "text-[var(--sw-text-muted)]"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Table List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("archived")}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                viewMode === "archived"
                  ? "bg-amber-orange-500 text-cream-50"
                  : "text-[var(--sw-text-muted)]"
              }`}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archived ({archivedTables.length})</span>
            </button>
          </div>

          {viewMode !== "archived" && (
            <select
              aria-label="Filter tables by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | TableStatus)
              }
              className="min-h-10 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs font-semibold text-[var(--sw-text)]"
            >
              <option value="all">All Statuses ({overview.length})</option>
              {(Object.keys(TABLE_STATUS_META) as TableStatus[]).map((st) => (
                <option key={st} value={st}>
                  {TABLE_STATUS_META[st].label}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--sw-text-muted)]">
          {(Object.keys(TABLE_STATUS_META) as TableStatus[]).map((st) => (
            <span key={st} className="inline-flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${TABLE_STATUS_META[st].dot}`}
              />
              <span>{TABLE_STATUS_META[st].label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Floor Plan Grid View */}
      {viewMode === "floor" &&
        (filteredOverview.length === 0 ? (
          <ManagerEmptyState
            icon={Armchair}
            title="No tables match this status"
            description="Adjust the status filter or add a new table to this branch."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredOverview.map((item) => {
              const { table, activeOrder, customer, durationMinutes } = item;
              const meta = TABLE_STATUS_META[table.status];
              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => setSelectedDetail(item)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer ${meta.cardBorder}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-lg font-bold text-[var(--sw-text)]">
                          {table.tableNumber}
                        </span>
                        <p className="text-[11px] capitalize text-[var(--sw-text-muted)]">
                          {table.type} · {table.floorSection || "Main Hall"}
                        </p>
                      </div>
                      <ManagerStatusBadge
                        label={meta.label}
                        tone={meta.badge}
                      />
                    </div>

                    <div className="mt-3 flex items-center gap-3 text-xs text-[var(--sw-text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {table.capacity} seats
                      </span>
                      <span className="font-mono text-[10px] text-[var(--sw-text-muted)]">
                        {table.id}
                      </span>
                    </div>
                  </div>

                  {activeOrder ? (
                    <div className="mt-4 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)]/90 p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-1 font-semibold text-[var(--sw-text)]">
                        <span className="truncate">
                          {customer?.name ?? activeOrder.customerName}
                        </span>
                        <span className="font-mono text-amber-orange-500">
                          {activeOrder.id}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--sw-text-muted)]">
                        <span>{activeOrder.waiterName}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {durationMinutes}m
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 text-[11px] text-[var(--sw-text-muted)]">
                      Click to inspect or update status
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        ))}

      {/* Structured List View */}
      {viewMode === "list" &&
        (filteredOverview.length === 0 ? (
          <ManagerEmptyState
            icon={Armchair}
            title="No tables found"
            description="Add a table or clear your status filter."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--sw-border)] bg-[var(--sw-surface)] text-[11px] font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
                    <th className="px-4 py-3.5">Table</th>
                    <th className="px-4 py-3.5">Capacity</th>
                    <th className="px-4 py-3.5">Type &amp; Section</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Active Session</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sw-border)]">
                  {filteredOverview.map((item) => {
                    const { table, activeOrder, customer } = item;
                    const meta = TABLE_STATUS_META[table.status];
                    return (
                      <tr
                        key={table.id}
                        className="hover:bg-[var(--sw-surface-muted)]/40"
                      >
                        <td className="px-4 py-3.5">
                          <span className="font-mono font-bold text-[var(--sw-text)]">
                            {table.tableNumber}
                          </span>
                          <span className="block font-mono text-[10px] text-[var(--sw-text-muted)]">
                            {table.id}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[var(--sw-text)]">
                          {table.capacity} guests
                        </td>
                        <td className="px-4 py-3.5 text-xs capitalize text-[var(--sw-text-secondary)]">
                          {table.type} · {table.floorSection || "Main Hall"}
                        </td>
                        <td className="px-4 py-3.5">
                          <ManagerStatusBadge
                            label={meta.label}
                            tone={meta.badge}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--sw-text-muted)]">
                          {activeOrder
                            ? `${customer?.name ?? activeOrder.customerName} (${activeOrder.id} · ${formatCurrencyPaise(activeOrder.totalPaise)})`
                            : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedDetail(item)}
                              className="rounded-lg border border-[var(--sw-border)] px-2.5 py-1 text-xs font-semibold text-[var(--sw-text)] hover:border-[var(--sw-border-gold)] cursor-pointer"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTable(table);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${table.tableNumber}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sw-border)] text-[var(--sw-text-secondary)] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setArchiveTarget(table)}
                              aria-label={`Archive ${table.tableNumber}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sw-border)] text-rose-400 cursor-pointer"
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {/* Archived Tables View */}
      {viewMode === "archived" &&
        (archivedTables.length === 0 ? (
          <ManagerEmptyState
            icon={Archive}
            title="No archived tables"
            description="Tables archived from this branch appear here so historical order references remain valid."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {archivedTables.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-[var(--sw-text)]">
                    {t.tableNumber}
                  </p>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    {t.capacity} seats · {t.type}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => handleRestore(t)}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore</span>
                </Button>
              </div>
            ))}
          </div>
        ))}

      {/* Table Detail Side/Center Modal */}
      <AnimatePresence>
        {selectedDetail && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="table-detail-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDetail(null)}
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
                  <span className="font-mono text-xs text-amber-orange-500">
                    {selectedDetail.table.id}
                  </span>
                  <h2
                    id="table-detail-title"
                    className="font-display text-2xl font-semibold text-[var(--sw-text)]"
                  >
                    Table {selectedDetail.table.tableNumber}
                  </h2>
                  <p className="text-xs capitalize text-[var(--sw-text-muted)]">
                    {selectedDetail.table.capacity} seats ·{" "}
                    {selectedDetail.table.type} ·{" "}
                    {selectedDetail.table.floorSection || "Main Hall"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDetail(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {selectedDetail.table.description && (
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    {selectedDetail.table.description}
                  </p>
                )}

                {selectedDetail.activeOrder ? (
                  <div className="rounded-2xl border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] p-4 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-amber-orange-500">
                      Active Dining Session
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-[var(--sw-text)]">
                      {selectedDetail.customer?.name ??
                        selectedDetail.activeOrder.customerName}
                    </p>
                    <div className="mt-2 space-y-1 text-[var(--sw-text-secondary)]">
                      <p>
                        Order ID:{" "}
                        <span className="font-mono font-semibold">
                          {selectedDetail.activeOrder.id}
                        </span>{" "}
                        ({selectedDetail.activeOrder.status})
                      </p>
                      <p>
                        Assigned Waiter:{" "}
                        {selectedDetail.activeOrder.waiterName}
                      </p>
                      <p>
                        Duration: ~{selectedDetail.durationMinutes ?? 15} mins ·
                        Total:{" "}
                        <span className="font-mono font-bold">
                          {formatCurrencyPaise(
                            selectedDetail.activeOrder.totalPaise
                          )}
                        </span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 text-xs text-[var(--sw-text-muted)]">
                    No active dining order on this table.
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Update Table Status
                  </label>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(Object.keys(TABLE_STATUS_META) as TableStatus[]).map(
                      (st) => {
                        const active = selectedDetail.table.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              handleStatusChange(selectedDetail.table, st)
                            }
                            className={`min-h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                              active
                                ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                                : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)]"
                            }`}
                          >
                            {TABLE_STATUS_META[st].label}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 border-t border-[var(--sw-border)] pt-4">
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      setEditingTable(selectedDetail.table);
                      setSelectedDetail(null);
                      setModalOpen(true);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit Table</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => setArchiveTarget(selectedDetail.table)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Archive Table</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <TableFormModal
        isOpen={modalOpen}
        editingTable={editingTable}
        branchName={selectedBranch?.name ?? ""}
        onClose={() => {
          setModalOpen(false);
          setEditingTable(null);
        }}
        onSubmitTable={handleSaveTable}
      />

      <ConfirmActionModal
        isOpen={Boolean(archiveTarget)}
        title="Archive Restaurant Table?"
        message={
          archiveTarget
            ? `Archiving ${archiveTarget.tableNumber} preserves historical orders while hiding the table from Waiter new-order selection. Occupied or reserved tables cannot be archived.`
            : ""
        }
        confirmLabel="Archive Table"
        onConfirm={handleArchiveConfirm}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
