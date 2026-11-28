"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  Info,
  Sparkles,
  UserCheck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { DEFAULT_ROLE, ROLE_OPTIONS } from "@/lib/auth/role-service";
import { Button } from "@/components/ui/Button";
import type { AppRole } from "@/types/role";

interface RoleSelectionModalProps {
  isOpen: boolean;
  initialRole?: AppRole;
  userName?: string;
  onConfirmRole: (role: AppRole) => void;
  onClose?: () => void;
}

const ROLE_ICONS: Record<AppRole, React.ComponentType<{ className?: string }>> = {
  waiter: UtensilsCrossed,
  manager: ChefHat,
  customer: UserCheck,
};

export function RoleSelectionModal({
  isOpen,
  initialRole = DEFAULT_ROLE,
  userName,
  onConfirmRole,
  onClose,
}: RoleSelectionModalProps) {
  const prefersReduced = useReducedMotion();
  const [selectedRole, setSelectedRole] = useState<AppRole>(initialRole);
  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  const selectedOption =
    ROLE_OPTIONS.find((item) => item.id === selectedRole) ?? ROLE_OPTIONS[0];

  const handleSelectRole = (role: AppRole) => {
    setSelectedRole(role);
    const option = ROLE_OPTIONS.find((item) => item.id === role);
    if (option && !option.available) {
      setComingSoonNotice(
        `${option.title} Portal is coming soon. Please select Waiter or Manager to continue.`
      );
    } else {
      setComingSoonNotice(null);
    }
  };

  const handleContinue = () => {
    if (!selectedOption.available) {
      setComingSoonNotice(
        `${selectedOption.title} experience is currently under development (Coming Soon). Select Waiter or Manager to proceed.`
      );
      return;
    }
    onConfirmRole(selectedRole);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal-950/85 backdrop-blur-md"
          />

          <motion.div
            initial={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: 16 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-6 shadow-[var(--sw-shadow)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-orange-400/30 bg-[var(--sw-accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-orange-500">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Select Workspace Role
                </span>
                <h2
                  id="role-modal-title"
                  className="mt-3 font-display text-2xl font-semibold tracking-tight text-[var(--sw-text)] sm:text-3xl"
                >
                  {userName ? `Welcome, ${userName}` : "Choose Your Workspace"}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--sw-text-muted)]">
                  Choose between the Waiter Floor App and Manager Operations
                  Portal. Waiter is selected by default.
                </p>
              </div>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close role switcher"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--sw-border)] text-[var(--sw-text-muted)] transition-colors hover:border-[var(--sw-border-gold)] hover:text-[var(--sw-text)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="Application Role"
              className="mt-6 space-y-3"
            >
              {ROLE_OPTIONS.map((option) => {
                const Icon = ROLE_ICONS[option.id];
                const isSelected = selectedRole === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectRole(option.id)}
                    className={`group relative flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-orange-400 cursor-pointer ${
                      isSelected
                        ? option.available
                          ? "border-amber-orange-500 bg-[var(--sw-accent-soft)] shadow-[0_10px_28px_-12px_rgba(224,109,43,0.45)]"
                          : "border-gold-400/60 bg-[var(--sw-gold-soft)]"
                        : "border-[var(--sw-border)] bg-[var(--sw-surface)] hover:border-[var(--sw-border-gold)]"
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        isSelected && option.available
                          ? "border-amber-orange-400/40 bg-amber-orange-500 text-cream-50"
                          : "border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-secondary)]"
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-semibold text-[var(--sw-text)]">
                            {option.title}
                          </span>
                          <span className="text-xs text-[var(--sw-text-muted)]">
                            · {option.subtitle}
                          </span>
                        </div>

                        {option.available ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-orange-500/35 bg-amber-orange-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-orange-500">
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            {option.badge || "Active"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--sw-gold)]">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Coming Soon
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--sw-text-muted)] sm:text-sm">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {comingSoonNotice && (
                <motion.div
                  key={comingSoonNotice}
                  role="status"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--sw-text-secondary)] sm:text-sm"
                >
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-orange-500"
                    aria-hidden="true"
                  />
                  <span>{comingSoonNotice}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[var(--sw-text-muted)]">
                Your role preference is saved locally for this browser.
              </p>

              <Button
                variant="primary"
                size="md"
                onClick={handleContinue}
                className="w-full sm:w-auto"
              >
                <span>
                  {selectedOption.available
                    ? `Continue as ${selectedOption.title}`
                    : "Coming Soon"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
