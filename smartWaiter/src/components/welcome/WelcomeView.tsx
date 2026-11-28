"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ShieldCheck, Sparkles, Utensils } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { AmbientBackdrop } from "@/components/ui/MotionPrimitives";
import { HeroShowcase } from "@/components/welcome/HeroShowcase";
import { CapabilityStrip } from "@/components/welcome/CapabilityStrip";

export function WelcomeView() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleGetStarted = () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => {
      router.push("/login");
    }, 240);
  };

  return (
    <div className="relative min-h-dvh flex flex-col justify-between overflow-x-hidden">
      <AmbientBackdrop variant="welcome" />

      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
        animate={
          isTransitioning
            ? { opacity: 0, y: -10, scale: 0.99 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 pb-10 pt-5 sm:px-8 sm:pt-7 lg:px-12"
      >
        {/* Top Minimal Navigation Bar */}
        <motion.header
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-between gap-4"
        >
          <BrandLogo href="/" showTagline />

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-gold-400/20 bg-charcoal-900/75 px-3 py-1.5 text-xs font-medium text-cream-200 md:inline-flex">
              <Utensils className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
              Hospitality Edition
            </span>
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center rounded-xl border border-gold-400/25 bg-charcoal-900/80 px-4 py-2 text-sm font-medium text-cream-100 transition-colors hover:border-amber-orange-400/50 hover:text-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-orange-400"
            >
              Sign In
            </Link>
          </div>
        </motion.header>

        {/* Main Hero Split Section */}
        <main className="my-auto pt-10 sm:pt-12 lg:pt-14">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy & CTA */}
            <div className="lg:col-span-6">
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-orange-400/30 bg-amber-orange-500/12 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-amber-orange-400">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  AI-Assisted Tableside Companion
                </span>
              </motion.div>

              {/* Headline with staggered reveal */}
              <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-cream-50 sm:text-5xl lg:text-6xl">
                <span className="block overflow-hidden">
                  <motion.span
                    className="block"
                    initial={prefersReduced ? { opacity: 1 } : { y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      duration: 0.65,
                      delay: 0.16,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    Smarter Service.
                  </motion.span>
                </span>
                <span className="mt-1 block overflow-hidden">
                  <motion.span
                    className="block bg-gradient-to-r from-cream-50 via-gold-300 to-amber-orange-400 bg-clip-text text-transparent"
                    initial={prefersReduced ? { opacity: 1 } : { y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      duration: 0.65,
                      delay: 0.28,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    Happier Customers.
                  </motion.span>
                </span>
              </h1>

              {/* Subtitle */}
              <motion.p
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: 0.36,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-5 max-w-xl text-base leading-relaxed text-cream-200/85 sm:text-lg"
              >
                Your intelligent restaurant companion. Discover trending dishes,
                personalize customer orders, and deliver exceptional dining
                experiences.
              </motion.p>

              {/* Primary CTA & Secondary text */}
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: 0.44,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center"
              >
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleGetStarted}
                  isLoading={isTransitioning}
                  loadingText="Opening Sign In..."
                  className="w-full sm:w-auto"
                >
                  <span>Get Started</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Button>

                <div className="flex items-center justify-center gap-2 text-sm text-cream-300/85 sm:justify-start sm:pl-2">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>Designed for modern restaurant teams.</span>
                </div>
              </motion.div>
            </div>

            {/* Right Visual Food Showcase */}
            <div className="lg:col-span-6 lg:pb-6">
              <HeroShowcase />
            </div>
          </div>

          <CapabilityStrip />
        </main>

        {/* Minimal Footer */}
        <footer className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-cream-100/8 pt-5 text-xs text-cream-300/65 sm:flex-row">
          <p>Smart Waiter Platform · Tableside Intelligence</p>
          <p>Built for seamless kitchen &amp; floor collaboration</p>
        </footer>
      </motion.div>
    </div>
  );
}
