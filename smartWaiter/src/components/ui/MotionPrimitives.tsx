"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export function AmbientBackdrop({ variant = "welcome" }: { variant?: "welcome" | "login" | "dashboard" }) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-charcoal-950"
    >
      {/* Subtle culinary linen/grain grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(212, 175, 55, 0.7) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Primary warm amber-orange glow */}
      <motion.div
        animate={
          prefersReduced
            ? undefined
            : {
                x: [0, 32, -18, 0],
                y: [0, -24, 18, 0],
                scale: [1, 1.08, 0.96, 1],
              }
        }
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute rounded-full blur-[120px] ${
          variant === "login"
            ? "-top-32 left-1/3 h-[440px] w-[440px] bg-amber-orange-500/18"
            : "-top-40 right-[-8%] h-[520px] w-[520px] bg-amber-orange-500/20"
        }`}
      />

      {/* Secondary warm gold ambient aura */}
      <motion.div
        animate={
          prefersReduced
            ? undefined
            : {
                x: [0, -28, 20, 0],
                y: [0, 26, -16, 0],
                scale: [1, 0.94, 1.06, 1],
              }
        }
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute bottom-[-18%] left-[-10%] h-[460px] w-[460px] rounded-full bg-gold-400/12 blur-[130px]"
      />

      {/* Subtle cream horizon sheen */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(247,241,231,0.045),transparent_60%)]" />
    </div>
  );
}

interface FloatingElementProps {
  children: React.ReactNode;
  delay?: number;
  amplitude?: number;
  duration?: number;
  className?: string;
}

export function FloatingElement({
  children,
  delay = 0,
  amplitude = 8,
  duration = 6,
  className = "",
}: FloatingElementProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={
        prefersReduced
          ? { opacity: 1, y: 0 }
          : {
              opacity: 1,
              y: [0, -amplitude, 0],
            }
      }
      transition={
        prefersReduced
          ? { duration: 0.4, delay }
          : {
              opacity: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] },
              y: {
                duration,
                delay: delay + 0.3,
                repeat: Infinity,
                ease: "easeInOut",
              },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
