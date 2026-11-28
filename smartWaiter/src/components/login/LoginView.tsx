"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AmbientBackdrop } from "@/components/ui/MotionPrimitives";
import { LoginForm } from "@/components/login/LoginForm";

export function LoginView() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative min-h-dvh flex flex-col justify-between overflow-x-hidden">
      <AmbientBackdrop variant="login" />

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-5 sm:px-8 sm:py-7">
        {/* Top bar */}
        <motion.header
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-between gap-4"
        >
          <BrandLogo href="/" size="sm" />

          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cream-100/12 bg-charcoal-900/75 px-3.5 py-2 text-xs font-medium text-cream-200 transition-colors hover:border-gold-400/35 hover:text-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-orange-400 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Welcome</span>
          </Link>
        </motion.header>

        {/* Main Split Container */}
        <main className="my-auto py-8 sm:py-10">
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-gold-400/20 bg-charcoal-900/85 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl lg:grid-cols-12"
          >
            {/* Left Ambiance Panel (hidden on small mobile, visible lg+ and compact top banner on md?) */}
            <div className="relative hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
              <Image
                src="/images/dining-experience.jpg"
                alt="Evening restaurant dining room with warm golden lighting"
                fill
                priority
                sizes="(max-width: 1024px) 0vw, 42vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/65 to-charcoal-950/40" />

              <div className="relative z-10 p-8">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-charcoal-950/75 px-3 py-1 text-xs font-medium text-gold-300 backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-amber-orange-400" aria-hidden="true" />
                  Evening Service Ready
                </span>
              </div>

              <div className="relative z-10 p-8">
                <p className="font-display text-3xl font-semibold leading-tight text-cream-50">
                  Every table deserves effortless hospitality.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-cream-200/85">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-orange-400" aria-hidden="true" />
                    <span>Daily, weekly &amp; monthly trending dish pulses</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-orange-400" aria-hidden="true" />
                    <span>Ingredient-level order customization tableside</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-orange-400" aria-hidden="true" />
                    <span>Direct handoff to the Manager Application</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Right Login Form Panel */}
            <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
              <div className="mx-auto max-w-md">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-orange-400">
                  Waiter Access Portal
                </span>
                <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-cream-50 sm:text-4xl">
                  Welcome Back
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-cream-200/80 sm:text-base">
                  Sign in to your waiter account and start serving smarter.
                </p>

                <LoginForm />
              </div>
            </div>
          </motion.div>
        </main>

        <footer className="text-center text-xs text-cream-300/60">
          Protected shift session · Designed for modern restaurant teams
        </footer>
      </div>
    </div>
  );
}
