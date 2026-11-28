"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import {
  ConfirmActionModal,
  ManagerEmptyState,
  ManagerPageHeader,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { Button } from "@/components/ui/Button";
import { SHIFT_DEFINITIONS } from "@/lib/mock/manager-data";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import {
  getManagerService,
  ManagerDomainError,
  type CreateAssignmentInput,
} from "@/lib/services/manager-service";
import type {
  AssignmentConflict,
  AssignmentScheduleType,
  ShiftType,
  WaiterAssignment,
  WaiterStaffProfile,
} from "@/types/manager";

type ViewMode = "daily" | "weekly" | "monthly";

const WEEKDAY_LABELS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

export function WaiterAssignmentsManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [waiters, setWaiters] = useState<WaiterStaffProfile[]>([]);
  const [assignments, setAssignments] = useState<WaiterAssignment[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>("daily");
  const [selectedDate, setSelectedDate] = useState("2026-11-28");
  const [selectedMonth, setSelectedMonth] = useState("2026-11");

  // Assignment Builder Form State
  const [waiterId, setWaiterId] = useState("wtr_pratik_01");
  const [scheduleType, setScheduleType] =
    useState<AssignmentScheduleType>("daily");
  const [shiftType, setShiftType] = useState<ShiftType>("Morning");
  const [zone, setZone] = useState("Tables 01 – 08");
  const [notes, setNotes] = useState("");
  const [dailyDate, setDailyDate] = useState("2026-11-30");
  const [weekStart, setWeekStart] = useState("2026-12-01");
  const [weekEnd, setWeekEnd] = useState("2026-12-07");
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([
    1, 2, 3, 4, 5,
  ]);
  const [monthInput, setMonthInput] = useState("2026-12");
  const [monthDays, setMonthDays] = useState<number[]>([
    1, 2, 3, 4, 5, 8, 9, 10,
  ]);

  const [conflicts, setConflicts] = useState<AssignmentConflict[]>([]);
  const [plannedDatesCount, setPlannedDatesCount] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<WaiterAssignment | null>(
    null
  );

  const loadData = useCallback(async () => {
    if (!selectedBranchId) return;
    const res =
      await managerService.listWaitersAndAssignments(selectedBranchId);
    setWaiters(res.waiters);
    setAssignments(res.assignments);
    setWaiterId((prev) =>
      res.waiters.some((w) => w.id === prev)
        ? prev
        : res.waiters[0]?.id ?? ""
    );
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
    return subscribeSharedStore(() => {
      void loadData();
    });
  }, [loadData]);

  const buildInput = useCallback((): CreateAssignmentInput => {
    return {
      waiterId,
      scheduleType,
      shiftType,
      zone,
      notes,
      date: dailyDate,
      startDate: weekStart,
      endDate: weekEnd,
      weekdays: selectedWeekdays,
      month: monthInput,
      monthDays,
    };
  }, [
    waiterId,
    scheduleType,
    shiftType,
    zone,
    notes,
    dailyDate,
    weekStart,
    weekEnd,
    selectedWeekdays,
    monthInput,
    monthDays,
  ]);

  useEffect(() => {
    let active = true;
    const runPreview = async () => {
      if (!selectedBranchId || waiters.length === 0) return;
      const preview = await managerService.previewAssignmentConflicts(
        selectedBranchId,
        buildInput()
      );
      if (!active) return;
      setConflicts(preview.conflicts);
      setPlannedDatesCount(preview.dates.length);
    };
    void runPreview();
    return () => {
      active = false;
    };
  }, [buildInput, waiters, assignments, managerService, selectedBranchId]);

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchId) return;
    setErrorMsg(null);
    setFeedback(null);
    try {
      const created = await managerService.createAssignments(
        selectedBranchId,
        buildInput()
      );
      setFeedback(
        `Scheduled ${created.length} ${shiftType} shift record(s) without conflicts.`
      );
      setNotes("");
      await loadData();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handleShiftEdit = async (
    assignment: WaiterAssignment,
    nextShift: ShiftType
  ) => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    try {
      await managerService.updateAssignment(selectedBranchId, assignment.id, {
        shiftType: nextShift,
      });
      setFeedback(`Updated shift on ${assignment.date} to ${nextShift}.`);
      await loadData();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget || !selectedBranchId) return;
    await managerService.cancelAssignment(selectedBranchId, cancelTarget.id);
    setFeedback(`Cancelled shift on ${cancelTarget.date}.`);
    setCancelTarget(null);
    await loadData();
  };

  const activeAssignments = useMemo(
    () => assignments.filter((a) => a.status === "Active"),
    [assignments]
  );

  // Compute view collections
  const dailyFiltered = activeAssignments.filter((a) => a.date === selectedDate);

  const weekDates = useMemo(() => {
    const start = new Date(`${selectedDate}T00:00:00`);
    const list: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      list.push(d.toISOString().slice(0, 10));
    }
    return list;
  }, [selectedDate]);

  const monthDaysGrid = useMemo(() => {
    const [yStr, mStr] = selectedMonth.split("-");
    const y = Number(yStr);
    const mIdx = Number(mStr) - 1;
    if (!y || mIdx < 0) return [];
    const totalDays = new Date(y, mIdx + 1, 0).getDate();
    return Array.from({ length: totalDays }, (_, idx) => {
      const day = idx + 1;
      const dateStr = `${y}-${String(mIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return {
        day,
        dateStr,
        items: activeAssignments.filter((a) => a.date === dateStr),
      };
    });
  }, [selectedMonth, activeAssignments]);

  const toggleWeekday = (day: number) => {
    setSelectedWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleMonthDay = (day: number) => {
    setMonthDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Staffing & Shifts"
        badge="Conflict Protection Active"
        title="Waiter Assignment & Shift Management"
        subtitle="Assign daily, weekly, or monthly waiter shifts with automatic overlap, duplicate, and leave validation."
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

      {/* Waiter Roster Overview */}
      <section aria-label="Waiter staff roster" className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--sw-text)]">
          Waiter Roster &amp; Availability
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {waiters.map((w) => {
            const waiterShifts = activeAssignments.filter(
              (a) => a.waiterId === w.id
            );
            const nextShift = waiterShifts[0];
            return (
              <div
                key={w.id}
                className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-cream-50"
                      style={{ backgroundColor: w.avatarColor }}
                    >
                      {w.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--sw-text)]">
                        {w.name}
                      </p>
                      <p className="font-mono text-[11px] text-amber-orange-500">
                        {w.employeeId}
                      </p>
                    </div>
                  </div>
                  <ManagerStatusBadge
                    label={w.availabilityStatus}
                    tone={
                      w.availabilityStatus === "Available"
                        ? "success"
                        : "warning"
                    }
                  />
                </div>

                <div className="mt-3 space-y-1 text-xs text-[var(--sw-text-muted)]">
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3" aria-hidden="true" />
                    <span>{w.contactNumber}</span>
                  </p>
                  <p>Zone: {w.assignedZone}</p>
                  <p className="font-medium text-[var(--sw-text-secondary)]">
                    {nextShift
                      ? `Next: ${nextShift.date} (${nextShift.shiftType})`
                      : "No active shifts"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Builder + Calendar Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Shift Assignment Form */}
        <section className="rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5 xl:col-span-5">
          <h2 className="font-display text-2xl font-semibold text-[var(--sw-text)]">
            Create Shift Assignment
          </h2>
          <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
            Weekly &amp; monthly schedules expand into individual dated shift
            records.
          </p>

          <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
            {/* Schedule Type Tabs */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-1">
              {(["daily", "weekly", "monthly"] as AssignmentScheduleType[]).map(
                (type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setScheduleType(type)}
                    className={`min-h-9 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      scheduleType === type
                        ? "bg-amber-orange-500 text-cream-50"
                        : "text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
                    }`}
                  >
                    {type}
                  </button>
                )
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Waiter
              </label>
              <select
                value={waiterId}
                onChange={(e) => setWaiterId(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              >
                {waiters.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.employeeId}) — {w.availabilityStatus}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Shift
                </label>
                <select
                  value={shiftType}
                  onChange={(e) => setShiftType(e.target.value as ShiftType)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                >
                  {SHIFT_DEFINITIONS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.label} ({s.displayTiming})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Floor Zone
                </label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                />
              </div>
            </div>

            {scheduleType === "daily" && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                  Shift Date
                </label>
                <input
                  type="date"
                  value={dailyDate}
                  onChange={(e) => setDailyDate(e.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                />
              </div>
            )}

            {scheduleType === "weekly" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={weekStart}
                      onChange={(e) => setWeekStart(e.target.value)}
                      className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs text-[var(--sw-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={weekEnd}
                      onChange={(e) => setWeekEnd(e.target.value)}
                      className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs text-[var(--sw-text)]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Weekdays
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {WEEKDAY_LABELS.map((item) => {
                      const active = selectedWeekdays.includes(item.day);
                      return (
                        <button
                          key={item.day}
                          type="button"
                          onClick={() => toggleWeekday(item.day)}
                          className={`min-h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                            active
                              ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                              : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-muted)]"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {scheduleType === "monthly" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Select Month
                  </label>
                  <input
                    type="month"
                    value={monthInput}
                    onChange={(e) => setMonthInput(e.target.value)}
                    className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                    Working Days in Month
                  </span>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                      const active = monthDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleMonthDay(day)}
                          className={`h-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                            active
                              ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                              : "border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-muted)]"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Festival patio coverage"
                className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
            </div>

            {/* Conflict Detection Box */}
            {conflicts.length > 0 ? (
              <div
                role="alert"
                className="space-y-1.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {conflicts.length} Shift Conflict(s) Detected
                  </span>
                </div>
                {conflicts.slice(0, 3).map((c, idx) => (
                  <p key={`${c.date}-${idx}`}>• {c.reason}</p>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Ready to schedule {plannedDatesCount} dated shift record(s)
                  with zero conflicts.
                </span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={conflicts.length > 0 || plannedDatesCount === 0}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Assign {plannedDatesCount} Shift(s)</span>
            </Button>
          </form>
        </section>

        {/* Right: Daily / Weekly / Monthly Calendar Views */}
        <section className="space-y-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 xl:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-1">
              {(
                [
                  { id: "daily", label: "Daily", icon: Clock },
                  { id: "weekly", label: "Weekly", icon: CalendarRange },
                  { id: "monthly", label: "Monthly", icon: CalendarDays },
                ] as {
                  id: ViewMode;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }[]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      active
                        ? "bg-amber-orange-500 text-cream-50"
                        : "text-[var(--sw-text-muted)] hover:text-[var(--sw-text)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {viewMode !== "monthly" ? (
              <input
                type="date"
                aria-label="Select schedule date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="min-h-9 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs text-[var(--sw-text)]"
              />
            ) : (
              <input
                type="month"
                aria-label="Select schedule month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="min-h-9 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-xs text-[var(--sw-text)]"
              />
            )}
          </div>

          {viewMode === "daily" && (
            <div className="space-y-3">
              {dailyFiltered.length === 0 ? (
                <ManagerEmptyState
                  icon={Calendar}
                  title={`No shifts scheduled for ${selectedDate}`}
                  description="Use the assignment builder on the left to assign available waiters for this date."
                />
              ) : (
                dailyFiltered.map((asg) => {
                  const waiter = waiters.find((w) => w.id === asg.waiterId);
                  return (
                    <div
                      key={asg.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-cream-50"
                          style={{
                            backgroundColor: waiter?.avatarColor || "#E06D2B",
                          }}
                        >
                          {waiter?.avatarInitials || "WT"}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[var(--sw-text)]">
                            {waiter?.name || asg.waiterId}
                          </p>
                          <p className="text-xs text-[var(--sw-text-muted)]">
                            {asg.shiftType} ({asg.startTime}–{asg.endTime}) ·{" "}
                            {asg.zone}
                          </p>
                          {asg.notes && (
                            <p className="mt-0.5 text-[11px] text-[var(--sw-gold)]">
                              {asg.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Edit shift type"
                          value={asg.shiftType}
                          onChange={(e) =>
                            handleShiftEdit(asg, e.target.value as ShiftType)
                          }
                          className="min-h-8 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2 text-xs text-[var(--sw-text)]"
                        >
                          {SHIFT_DEFINITIONS.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(asg)}
                          aria-label="Cancel assignment"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sw-border)] text-rose-400 hover:border-rose-400/50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {viewMode === "weekly" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {weekDates.map((d) => {
                const dayItems = activeAssignments.filter((a) => a.date === d);
                return (
                  <div
                    key={d}
                    className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--sw-border)] pb-2">
                      <span className="font-mono text-xs font-semibold text-[var(--sw-text)]">
                        {d}
                      </span>
                      <span className="text-[11px] text-[var(--sw-text-muted)]">
                        {dayItems.length} staff
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {dayItems.length === 0 ? (
                        <p className="text-xs text-[var(--sw-text-muted)]">
                          Unstaffed
                        </p>
                      ) : (
                        dayItems.map((asg) => {
                          const waiter = waiters.find(
                            (w) => w.id === asg.waiterId
                          );
                          return (
                            <div
                              key={asg.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-[var(--sw-surface-elevated)] px-2.5 py-1.5 text-xs"
                            >
                              <span className="truncate font-medium text-[var(--sw-text)]">
                                {waiter?.name} · {asg.shiftType}
                              </span>
                              <button
                                type="button"
                                onClick={() => setCancelTarget(asg)}
                                className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === "monthly" && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
              {monthDaysGrid.map((cell) => (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cell.dateStr);
                    setViewMode("daily");
                  }}
                  className={`flex min-h-20 flex-col justify-between rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    cell.items.length > 0
                      ? "border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)]"
                      : "border-[var(--sw-border)] bg-[var(--sw-surface)]"
                  }`}
                >
                  <span className="font-mono text-xs font-bold text-[var(--sw-text)]">
                    {cell.day}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--sw-text-muted)]">
                    {cell.items.length > 0
                      ? `${cell.items.length} shift(s)`
                      : "Open"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmActionModal
        isOpen={Boolean(cancelTarget)}
        title="Cancel Waiter Shift?"
        message={
          cancelTarget
            ? `Cancel the ${cancelTarget.shiftType} shift scheduled on ${cancelTarget.date}?`
            : ""
        }
        confirmLabel="Cancel Shift"
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
