"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-amber-orange-500 via-amber-orange-500 to-amber-orange-600 text-cream-50 shadow-[0_10px_28px_-6px_rgba(224,109,43,0.55)] hover:shadow-[0_14px_34px_-6px_rgba(224,109,43,0.72)] border border-amber-orange-400/35",
  secondary:
    "bg-charcoal-850/90 text-cream-100 border border-gold-400/25 hover:border-gold-400/50 hover:bg-charcoal-800 shadow-[0_8px_24px_rgba(0,0,0,0.3)]",
  ghost:
    "bg-transparent text-cream-200 hover:text-cream-50 hover:bg-charcoal-800/60 border border-transparent",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-11 px-5 py-2.5 text-sm rounded-xl",
  lg: "min-h-12 sm:min-h-[52px] px-7 py-3.5 text-base rounded-2xl",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  loadingText,
  fullWidth = false,
  className = "",
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { scale: 1.015, y: -1 }}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      className={`group relative inline-flex items-center justify-center gap-2.5 font-semibold tracking-tight transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-orange-400 disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer select-none ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{loadingText || "Please wait..."}</span>
        </>
      ) : (
        children
      )}
    </motion.button>
  );
}
