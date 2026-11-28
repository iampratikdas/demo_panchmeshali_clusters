"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Flame,
  Send,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

const CAPABILITIES = [
  {
    icon: Flame,
    title: "Trending Insights",
    description: "Spot top-ordered dishes across daily, weekly, and monthly service.",
  },
  {
    icon: Sparkles,
    title: "Smart Recommendations",
    description: "Surface curated food pairings and add-on suggestions tableside.",
  },
  {
    icon: SlidersHorizontal,
    title: "Precision Modifiers",
    description: "Tailor ingredients and quantities effortlessly to every guest.",
  },
  {
    icon: Send,
    title: "Manager Sync",
    description: "Dispatch verified orders straight to the Manager Application.",
  },
];

export function CapabilityStrip() {
  const prefersReduced = useReducedMotion();

  return (
    <motion.section
      aria-label="Platform capabilities"
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mt-14 border-t border-gold-400/15 pt-8 sm:mt-16 lg:mt-20"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CAPABILITIES.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.title}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.45,
                delay: 0.55 + idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group rounded-2xl border border-cream-100/8 bg-charcoal-900/60 p-4 transition-colors duration-200 hover:border-gold-400/30 hover:bg-charcoal-850/80"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-orange-400/25 bg-amber-orange-500/12 text-amber-orange-400 transition-transform duration-200 group-hover:scale-105">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-sm font-semibold text-cream-50">
                  {item.title}
                </h2>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-cream-300/80">
                {item.description}
              </p>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}
