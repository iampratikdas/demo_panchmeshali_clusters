"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Clock,
  LogOut,
  MapPin,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  UtensilsCrossed,
} from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import type {
  RestaurantInfo,
  WaiterNotification,
  WaiterOperatorProfile,
} from "@/types/waiter";

interface WaiterHeaderProps {
  restaurant: RestaurantInfo;
  waiter: WaiterOperatorProfile;
  notifications: WaiterNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onToggleSidebar: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
}

export function WaiterHeader({
  restaurant,
  waiter,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onToggleSidebar,
  onSwitchRole,
  onSignOut,
}: WaiterHeaderProps) {
  const { theme, mounted, toggleTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface)]/90 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left Section: Sidebar Toggle + Restaurant Brand */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation sidebar"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] focus-visible:outline-2 focus-visible:outline-amber-orange-400 md:inline-flex cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border-gold)] bg-gradient-to-br from-charcoal-800 to-charcoal-950 text-amber-orange-400 shadow-sm">
              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold tracking-tight text-[var(--sw-text)] sm:text-base">
                  {restaurant.name}
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sw-gold)] sm:inline-flex">
                  <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                  {restaurant.branch}
                </span>
              </div>
              <p className="truncate text-[11px] text-[var(--sw-text-muted)] sm:hidden">
                {restaurant.branch} · {waiter.shift.shiftName}
              </p>
              <p className="hidden text-[11px] text-[var(--sw-text-muted)] sm:block">
                Smart Waiter Operations · {waiter.shift.assignedTables}
              </p>
            </div>
          </div>
        </div>

        {/* Right Section: Shift Pill, Notifications, Theme Toggle, Profile */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* Shift Badge (Desktop/Tablet) */}
          <div className="hidden items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 py-1.5 lg:flex">
            <Clock
              className="h-3.5 w-3.5 text-amber-orange-500"
              aria-hidden="true"
            />
            <div className="leading-tight">
              <span className="block text-[11px] font-semibold text-[var(--sw-text)]">
                {waiter.shift.shiftName}
              </span>
              <span className="block text-[10px] text-[var(--sw-text-muted)]">
                {waiter.shift.timing}
              </span>
            </div>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              mounted && theme === "light"
                ? "Switch to dark mode"
                : "Switch to light mode"
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-amber-orange-500 focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer"
          >
            {mounted && theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer"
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
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] shadow-[var(--sw-shadow)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--sw-border)] px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--sw-text)]">
                        Floor Alerts
                      </p>
                      <p className="text-[11px] text-[var(--sw-text-muted)]">
                        {unreadCount} unread notifications
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-amber-orange-500 hover:bg-[var(--sw-accent-soft)] cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 divide-y divide-[var(--sw-border)] overflow-y-auto">
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onMarkNotificationRead(item.id)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--sw-surface-muted)] cursor-pointer ${
                          item.unread ? "bg-[var(--sw-accent-soft)]/50" : ""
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
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-expanded={profileOpen}
              aria-label="Open waiter profile menu"
              className="flex min-h-10 items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] py-1 pl-1.5 pr-2.5 transition-colors hover:border-[var(--sw-border-gold)] focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-cream-50"
                style={{ backgroundColor: waiter.avatarColor }}
              >
                {waiter.avatarInitials}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-xs font-semibold text-[var(--sw-text)]">
                  {waiter.name}
                </span>
                <span className="block text-[10px] text-[var(--sw-text-muted)]">
                  {waiter.roleTitle}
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
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-2 shadow-[var(--sw-shadow)]"
                >
                  <div className="rounded-xl bg-[var(--sw-surface-muted)] p-3">
                    <p className="text-sm font-semibold text-[var(--sw-text)]">
                      {waiter.name}
                    </p>
                    <p className="font-mono text-[11px] text-amber-orange-500">
                      {waiter.employeeId} · {waiter.shift.status}
                    </p>
                    <div className="mt-2 space-y-0.5 text-[11px] text-[var(--sw-text-muted)]">
                      <p>{waiter.shift.shiftName}</p>
                      <p>{waiter.shift.timing}</p>
                      <p>{waiter.shift.assignedTables}</p>
                    </div>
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
