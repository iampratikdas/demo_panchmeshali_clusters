"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Clock,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { AmbientBackdrop } from "@/components/ui/MotionPrimitives";

export function DashboardPlaceholder() {
  const { status, user, expiresAt, logout } = useAuth();
  const prefersReduced = useReducedMotion();

  if (status !== "authenticated" || !user) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <AmbientBackdrop variant="dashboard" />
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-gold-400/20 bg-charcoal-900/85 px-8 py-7 backdrop-blur-xl">
          <Loader2
            className="h-6 w-6 animate-spin text-amber-orange-400"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-cream-100">
            Verifying your waiter shift session...
          </p>
        </div>
      </div>
    );
  }

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Active shift";

  return (
    <div className="relative min-h-dvh flex flex-col justify-between overflow-x-hidden">
      <AmbientBackdrop variant="dashboard" />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-6 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo href="/dashboard" size="sm" showTagline />

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-gold-400/20 bg-charcoal-900/80 px-3.5 py-2 text-xs text-cream-200 sm:flex">
              <UserCircle2 className="h-4 w-4 text-gold-400" aria-hidden="true" />
              <span className="font-medium text-cream-50">{user.name}</span>
              <span className="font-mono text-amber-orange-400">
                {user.employeeId}
              </span>
            </div>

            <Button variant="secondary" size="md" onClick={logout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </Button>
          </div>
        </header>

        <main className="my-auto py-12">
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-2xl rounded-[28px] border border-gold-400/25 bg-charcoal-900/85 p-7 text-center shadow-[0_32px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:p-11"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-orange-400/30 bg-amber-orange-500/12 px-3.5 py-1.5 text-xs font-semibold text-amber-orange-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Authenticated Session Active
            </span>

            <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-cream-50 sm:text-5xl">
              Waiter Dashboard – Coming Soon
            </h1>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-cream-200/85 sm:text-base">
              Welcome, <strong className="text-cream-50">{user.name}</strong>.
              Your ordering workspace—complete with trending dishes, smart
              recommendations, and Manager App handoff—is being prepared for the
              next phase.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
              <div className="rounded-2xl border border-cream-100/10 bg-charcoal-950/70 p-4">
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold-300">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Verified Profile
                </span>
                <p className="mt-2 text-sm font-semibold text-cream-50">
                  {user.name}
                </p>
                <p className="mt-0.5 font-mono text-xs text-cream-300/75">
                  {user.employeeId} · {user.email}
                </p>
              </div>

              <div className="rounded-2xl border border-cream-100/10 bg-charcoal-950/70 p-4">
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-orange-400">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Token Status
                </span>
                <p className="mt-2 text-sm font-semibold text-cream-50">
                  Valid localStorage Session
                </p>
                <p className="mt-0.5 text-xs text-cream-300/75">
                  Expires: {formattedExpiry}
                </p>
              </div>
            </div>
          </motion.div>
        </main>

        <footer className="text-center text-xs text-cream-300/60">
          Smart Waiter · Protected Route Preview
        </footer>
      </div>
    </div>
  );
}
