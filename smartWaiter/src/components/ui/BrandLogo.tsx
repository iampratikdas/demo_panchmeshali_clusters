"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
  showTagline?: boolean;
}

export function BrandLogo({
  href = "/",
  size = "md",
  showTagline = false,
}: BrandLogoProps) {
  const iconDim = size === "sm" ? "h-9 w-9" : "h-10 w-10";

  const content = (
    <span className="group inline-flex items-center gap-3 focus:outline-none">
      <motion.span
        whileHover={{ rotate: 6, scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: "spring", stiffness: 360, damping: 24 }}
        className={`relative flex ${iconDim} items-center justify-center rounded-xl border border-gold-400/30 bg-gradient-to-br from-charcoal-800 via-charcoal-900 to-charcoal-950 shadow-[0_6px_20px_rgba(224,109,43,0.18)]`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="h-5 w-5"
        >
          {/* Minimalist cloche dome + intelligent spark */}
          <path
            d="M6 21.5H26"
            stroke="#D4AF37"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M8.5 21.5C8.5 15.701 11.858 11 16 11C20.142 11 23.5 15.701 23.5 21.5"
            stroke="#FAF6F0"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="16" cy="8.5" r="1.5" fill="#E06D2B" />
          <path
            d="M16 14.2L16.85 16.15L18.8 17L16.85 17.85L16 19.8L15.15 17.85L13.2 17L15.15 16.15L16 14.2Z"
            fill="#E06D2B"
          />
        </svg>
      </motion.span>

      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-1.5 text-base font-semibold tracking-tight text-cream-50 sm:text-lg">
          <span>Smart</span>
          <span className="text-amber-orange-400">Waiter</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-gold-300/80">
            Hospitality Intelligence
          </span>
        )}
      </span>
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-orange-400"
    >
      {content}
    </Link>
  );
}
