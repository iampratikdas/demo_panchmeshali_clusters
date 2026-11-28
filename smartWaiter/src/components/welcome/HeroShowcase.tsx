"use client";

import React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Flame, SlidersHorizontal, Sparkles, TrendingUp } from "lucide-react";
import { FloatingElement } from "@/components/ui/MotionPrimitives";

export function HeroShowcase() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
      {/* Warm ambient ring behind hero centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-amber-orange-500/20 via-gold-400/10 to-transparent blur-2xl"
      />

      {/* Main culinary photography frame */}
      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-gold-400/25 bg-charcoal-900/90 p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px]">
          <Image
            src="/images/hero-dish.jpg"
            alt="Seared duck breast with golden saffron reduction plated for table service"
            fill
            priority
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 560px"
            className="object-cover transition-transform duration-700 hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 via-charcoal-950/20 to-transparent" />

          {/* Top-left subtle live table intelligence pill */}
          <div className="absolute left-3.5 top-3.5 sm:left-4 sm:top-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-charcoal-950/80 px-3 py-1.5 text-xs font-medium text-cream-100 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-orange-400 animate-pulse" />
              Live Menu Intelligence
            </span>
          </div>

          {/* Bottom-left dish insight overlay */}
          <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-3 sm:inset-x-5 sm:bottom-5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-gold-300">
                Chef&apos;s Spotlight · Table 08
              </p>
              <p className="mt-0.5 truncate font-display text-xl font-semibold text-cream-50 sm:text-2xl">
                Herb-Crusted Duck &amp; Saffron Jus
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-amber-orange-400/35 bg-charcoal-950/85 px-3 py-2 text-right backdrop-blur-md">
              <span className="flex items-center justify-end gap-1 text-[11px] font-medium text-amber-orange-400">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                +38%
              </span>
              <span className="block text-[10px] text-cream-300">Tonight</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating secondary dish card: top-right on sm+, tucked neatly on mobile */}
      <FloatingElement
        delay={0.45}
        amplitude={7}
        duration={6.5}
        className="mt-3 grid grid-cols-2 gap-3 sm:mt-0"
      >
        <div className="sm:absolute sm:-left-6 sm:top-14 sm:z-10 sm:w-52">
          <div className="flex items-center gap-2.5 rounded-2xl border border-gold-400/25 bg-charcoal-900/92 p-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-cream-100/10">
              <Image
                src="/images/trending-pasta.jpg"
                alt="Black Truffle Tagliatelle"
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-orange-400">
                <Flame className="h-3 w-3" aria-hidden="true" />
                Trending #1
              </span>
              <p className="truncate text-xs font-semibold text-cream-50">
                Truffle Tagliatelle
              </p>
              <p className="truncate text-[11px] text-cream-300/80">
                Weekly favorite
              </p>
            </div>
          </div>
        </div>

        <div className="sm:absolute sm:-bottom-6 sm:right-4 sm:z-10 sm:w-60">
          <div className="flex items-center gap-2.5 rounded-2xl border border-gold-400/25 bg-charcoal-900/92 p-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-cream-100/10">
              <Image
                src="/images/signature-appetizer.jpg"
                alt="Heirloom Fig Burrata"
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gold-300">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Smart Pairing
              </span>
              <p className="truncate text-xs font-semibold text-cream-50">
                Heirloom Fig Burrata
              </p>
              <p className="flex items-center gap-1 truncate text-[11px] text-cream-300/80">
                <SlidersHorizontal className="h-3 w-3 text-amber-orange-400" aria-hidden="true" />
                No nuts · Extra basil
              </p>
            </div>
          </div>
        </div>
      </FloatingElement>
    </div>
  );
}
