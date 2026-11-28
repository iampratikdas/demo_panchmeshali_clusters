"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  ChefHat,
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import type {
  ManagerNotification,
  ManagerProfile,
  RestaurantBranch,
  RestaurantDetails,
} from "@/types/manager";

interface ManagerHeaderProps {
  restaurant: RestaurantDetails;
  manager: ManagerProfile;
  branches: RestaurantBranch[];
  selectedBranch: RestaurantBranch;
  notifications: ManagerNotification[];
  onSwitchBranch: (branchId: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onToggleSidebar: () => void;
  onOpenMobileDrawer: () => void;
  onSwitchRole: () => void;
  onResetDemoData: () => void;
  onSignOut: () => void;
}

export function ManagerHeader({
  restaurant,
  manager,
  branches,
  selectedBranch,
  notifications,
  onSwitchBranch,
  onMarkNotificationRead,
  onMarkAllRead,
  onToggleSidebar,
  onOpenMobileDrawer,
  onSwitchRole,
  onResetDemoData,
  onSignOut,
}: ManagerHeaderProps) {
  const { theme, mounted, toggleTheme } = useTheme();
  const [branchOpen, setBranchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [clockText, setClockText] = useState<string>("");

  const branchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const updateClock = () => {
      const formatted = new Date().toLocaleString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      setClockText(formatted);
    };

    updateClock();
    const timer = setInterval(updateClock, 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (branchRef.current && !branchRef.current.contains(target)) {
        setBranchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setBranchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface)]/92 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        {/* Left: Navigation toggles + Restaurant branding + Branch Switcher */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="Open manager menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)] md:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle manager sidebar"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] md:inline-flex cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2.5">
            <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border-gold)] bg-gradient-to-br from-charcoal-800 to-charcoal-950 text-gold-300 shadow-sm sm:flex">
              <ChefHat className="h-4 w-4" aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <span className="block truncate text-sm font-semibold tracking-tight text-[var(--sw-text)] sm:text-base">
                {restaurant.name}
              </span>
              <p className="hidden truncate text-[11px] text-[var(--sw-text-muted)] sm:block">
                Manager Operations Console
              </p>
            </div>
          </div>

          {/* Branch Switcher Dropdown */}
          {branches.length > 0 && (
            <div className="relative" ref={branchRef}>
              <button
                type="button"
                onClick={() => {
                  setBranchOpen((prev) => !prev);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                aria-expanded={branchOpen}
                aria-label={`Select restaurant branch (current: ${selectedBranch.name})`}
                className="flex min-h-10 max-w-[175px] items-center gap-1.5 rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sw-text)] transition-colors hover:border-amber-orange-500 sm:max-w-[230px] sm:px-3 cursor-pointer"
              >
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-amber-orange-500"
                  aria-hidden="true"
                />
                <span className="truncate">{selectedBranch.name}</span>
                {branches.length > 1 && (
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sw-text-muted)]"
                    aria-hidden="true"
                  />
                )}
              </button>

              <AnimatePresence>
                {branchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-2 shadow-[var(--sw-shadow)]"
                  >
                    <div className="border-b border-[var(--sw-border)] px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-orange-500">
                        Authorized Branches ({branches.length})
                      </p>
                      <p className="text-[11px] text-[var(--sw-text-muted)]">
                        Switching reloads branch menus, tables &amp; orders.
                      </p>
                    </div>

                    <div className="mt-1.5 max-h-64 space-y-1 overflow-y-auto">
                      {branches.map((branch) => {
                        const isSelected = branch.id === selectedBranch.id;
                        return (
                          <button
                            key={branch.id}
                            type="button"
                            onClick={() => {
                              onSwitchBranch(branch.id);
                              setBranchOpen(false);
                            }}
                            className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[var(--sw-accent-soft)] text-[var(--sw-text)]"
                                : "hover:bg-[var(--sw-surface-muted)]"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-[var(--sw-text)]">
                                  {branch.name}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                                    branch.status === "active"
                                      ? "bg-emerald-500/15 text-emerald-500"
                                      : "bg-amber-orange-500/15 text-amber-orange-500"
                                  }`}
                                >
                                  {branch.status.replace("_", " ")}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-[var(--sw-text-muted)]">
                                {branch.address}
                              </p>
                            </div>
                            {isSelected && (
                              <Check
                                className="mt-0.5 h-4 w-4 shrink-0 text-amber-orange-500"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-1.5 border-t border-[var(--sw-border)] pt-1.5">
                      <Link
                        href="/manager/branches"
                        onClick={() => setBranchOpen(false)}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-amber-orange-500 hover:bg-[var(--sw-accent-soft)]"
                      >
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Manage Restaurant Branches</span>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Right: Clock, Theme, Notifications, Profile Dropdown */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {clockText && (
            <div className="hidden items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 py-1.5 text-xs lg:flex">
              <CalendarClock
                className="h-3.5 w-3.5 text-amber-orange-500"
                aria-hidden="true"
              />
              <span className="font-medium text-[var(--sw-text-secondary)]">
                {clockText}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              mounted && theme === "light"
                ? "Switch to dark mode"
                : "Switch to light mode"
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-amber-orange-500 cursor-pointer"
          >
            {mounted && theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
                setBranchOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-orange-500 px-1 text-[10px] font-bold text-cream-50">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] shadow-[var(--sw-shadow)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--sw-border)] px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--sw-text)]">
                        {selectedBranch.name} Alerts
                      </p>
                      <p className="text-[11px] text-[var(--sw-text-muted)]">
                        {unreadCount} unread
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-amber-orange-500 hover:bg-[var(--sw-accent-soft)] cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 divide-y divide-[var(--sw-border)] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-[var(--sw-text-muted)]">
                        No alerts for this branch.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onMarkNotificationRead(item.id)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--sw-surface-muted)] cursor-pointer ${
                            item.unread ? "bg-[var(--sw-accent-soft)]/45" : ""
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              item.unread
                                ? "bg-amber-orange-500"
                                : "bg-transparent"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-semibold text-[var(--sw-text)]">
                                {item.title}
                              </p>
                              <span className="shrink-0 text-[10px] text-[var(--sw-text-muted)]">
                                {item.timeAgo}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-[var(--sw-text-muted)]">
                              {item.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Manager Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
                setBranchOpen(false);
              }}
              aria-expanded={profileOpen}
              aria-label="Open manager profile menu"
              className="flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] py-1 pl-1.5 pr-2.5 transition-colors hover:border-[var(--sw-border-gold)] cursor-pointer"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-cream-50"
                style={{ backgroundColor: manager.avatarColor }}
              >
                {manager.avatarInitials}
              </span>
              <span className="hidden text-left leading-tight xl:block">
                <span className="block text-xs font-semibold text-[var(--sw-text)]">
                  {manager.name}
                </span>
                <span className="block text-[10px] text-[var(--sw-text-muted)]">
                  {selectedBranch.code}
                </span>
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 text-[var(--sw-text-muted)]"
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-2 shadow-[var(--sw-shadow)]"
                >
                  <div className="rounded-xl bg-[var(--sw-surface-muted)] p-3">
                    <p className="text-sm font-semibold text-[var(--sw-text)]">
                      {manager.name}
                    </p>
                    <p className="font-mono text-[11px] text-amber-orange-500">
                      {manager.employeeId} · {manager.roleTitle}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--sw-text-muted)]">
                      Active: {selectedBranch.name}
                    </p>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSwitchRole();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--sw-text-secondary)] transition-colors hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text)] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Switch Workspace Role</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onResetDemoData();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--sw-gold)] transition-colors hover:bg-[var(--sw-gold-soft)] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset POC Demo Data</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-amber-orange-500 transition-colors hover:bg-[var(--sw-accent-soft)] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
