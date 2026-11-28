"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ForgotPasswordModal({
  isOpen,
  onClose,
}: ForgotPasswordModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-charcoal-950/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-gold-400/25 bg-charcoal-900 p-6 shadow-[0_28px_70px_rgba(0,0,0,0.8)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-orange-400/30 bg-amber-orange-500/15 text-amber-orange-400">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="forgot-password-title"
                    className="font-display text-2xl font-semibold text-cream-50"
                  >
                    Shift Credential Help
                  </h2>
                  <p className="text-xs text-cream-300/75">
                    Account recovery protocol
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-100/10 text-cream-300 transition-colors hover:border-cream-100/25 hover:text-cream-50 focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-cream-100/10 bg-charcoal-950/70 p-4 text-sm leading-relaxed text-cream-200/90">
              <p>
                For floor security, waiter passcodes are managed by your
                restaurant&apos;s{" "}
                <strong className="font-semibold text-cream-50">
                  Shift Manager
                </strong>{" "}
                through the Manager Application.
              </p>
              <div className="flex items-start gap-2.5 rounded-xl border border-gold-400/20 bg-gold-400/8 p-3 text-xs text-gold-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Prototype mode: Use any valid Email or Employee ID (e.g.{" "}
                  <code className="font-mono text-cream-50">WTR-1042</code>) and
                  any password of at least 6 characters to test sign-in.
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button variant="primary" size="md" onClick={onClose}>
                Got it, back to Sign In
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
