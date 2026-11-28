"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Armchair, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { UpsertTableInput } from "@/lib/services/manager-service";
import type {
  RestaurantTable,
  TableStatus,
  TableType,
} from "@/types/manager";

interface TableFormModalProps {
  isOpen: boolean;
  editingTable: RestaurantTable | null;
  branchName: string;
  onClose: () => void;
  onSubmitTable: (
    input: UpsertTableInput,
    existingId?: string
  ) => Promise<void>;
}

function TableFormBody({
  editingTable,
  branchName,
  onClose,
  onSubmitTable,
}: {
  editingTable: RestaurantTable | null;
  branchName: string;
  onClose: () => void;
  onSubmitTable: (
    input: UpsertTableInput,
    existingId?: string
  ) => Promise<void>;
}) {
  const [tableNumber, setTableNumber] = useState(
    editingTable?.tableNumber ?? ""
  );
  const [capacity, setCapacity] = useState(
    editingTable ? String(editingTable.capacity) : "4"
  );
  const [type, setType] = useState<TableType>(editingTable?.type ?? "indoor");
  const [floorSection, setFloorSection] = useState(
    editingTable?.floorSection ?? "Main Hall"
  );
  const [description, setDescription] = useState(
    editingTable?.description ?? ""
  );
  const [status, setStatus] = useState<TableStatus>(
    editingTable?.status ?? "available"
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!tableNumber.trim()) {
      setFormError("Table number or name is mandatory.");
      return;
    }
    const capNum = Number(capacity);
    if (!Number.isFinite(capNum) || capNum <= 0) {
      setFormError("Seating capacity must be greater than zero.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmitTable(
        {
          tableNumber: tableNumber.trim(),
          capacity: capNum,
          type,
          floorSection: floorSection.trim() || undefined,
          description: description.trim() || undefined,
          status,
        },
        editingTable?.id
      );
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save table."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 10 }}
      className="relative z-10 w-full max-w-lg rounded-3xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--sw-border)] pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-orange-500/35 bg-[var(--sw-accent-soft)] text-amber-orange-500">
            <Armchair className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="table-modal-title"
              className="font-display text-2xl font-semibold text-[var(--sw-text)]"
            >
              {editingTable
                ? `Edit ${editingTable.tableNumber}`
                : "Add Restaurant Table"}
            </h2>
            <p className="text-xs text-[var(--sw-text-muted)]">
              Branch: {branchName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close table modal"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs font-medium text-rose-300"
          >
            {formError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
              Table Number / Name *
            </label>
            <input
              type="text"
              required
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. T-11"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 font-mono text-sm uppercase text-[var(--sw-text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
              Seating Capacity *
            </label>
            <input
              type="number"
              required
              min="1"
              max="30"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
              Table Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TableType)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm capitalize text-[var(--sw-text)]"
            >
              <option value="indoor">Indoor</option>
              <option value="outdoor">Outdoor</option>
              <option value="private">Private</option>
              <option value="family">Family</option>
              <option value="bar">Bar</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
              Floor / Section
            </label>
            <input
              type="text"
              value={floorSection}
              onChange={(e) => setFloorSection(e.target.value)}
              placeholder="e.g. Main Hall / Patio"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            />
          </div>
        </div>

        {!editingTable && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
              Initial Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TableStatus)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
            >
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="cleaning">Cleaning</option>
              <option value="out_of_service">Out of Service</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
            Description (Optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Window corner booth near garden"
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
          />
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--sw-border)] pt-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSaving}
          >
            {editingTable ? "Update Table" : "Add Table"}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}

export function TableFormModal({
  isOpen,
  editingTable,
  branchName,
  onClose,
  onSubmitTable,
}: TableFormModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="table-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
          />

          <TableFormBody
            key={editingTable?.id ?? "new-table"}
            editingTable={editingTable}
            branchName={branchName}
            onClose={onClose}
            onSubmitTable={onSubmitTable}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
