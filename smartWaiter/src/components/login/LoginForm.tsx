"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthServiceError } from "@/lib/auth/auth-service";
import { Button } from "@/components/ui/Button";
import { ForgotPasswordModal } from "@/components/login/ForgotPasswordModal";

interface LoginFormValues {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPLOYEE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/;

export function LoginForm() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isForgotOpen, setIsForgotOpen] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      identifier: "",
      password: "",
      rememberMe: true,
    },
    mode: "onTouched",
  });

  const rememberMe = useWatch({ control, name: "rememberMe" });

  const handleDemoFill = () => {
    setServerError(null);
    clearSessionNotice();
    setValue("identifier", "WTR-1042", { shouldValidate: true });
    setValue("password", "service2026", { shouldValidate: true });
    clearErrors();
  };

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    clearSessionNotice();

    try {
      await login({
        identifier: values.identifier,
        password: values.password,
        rememberMe: values.rememberMe,
      });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        setServerError(error.message);
      } else {
        setServerError(
          "Unable to sign in right now. Please try again in a moment."
        );
      }
    }
  };

  const activeBanner = serverError || sessionNotice;

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-7 space-y-5"
      >
        <AnimatePresence mode="wait">
          {activeBanner && (
            <motion.div
              key={activeBanner}
              role="alert"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="flex items-start gap-3 rounded-2xl border border-amber-orange-500/40 bg-amber-orange-500/12 px-4 py-3 text-sm text-cream-100"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-orange-400"
                aria-hidden="true"
              />
              <span className="leading-snug">{activeBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Email address / Employee ID */}
        <div>
          <label
            htmlFor="identifier"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-cream-200/90"
          >
            Email Address or Employee ID
          </label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-cream-300/60">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              placeholder="e.g. elena@bistro.app or WTR-1042"
              aria-invalid={errors.identifier ? "true" : "false"}
              aria-describedby={errors.identifier ? "identifier-error" : undefined}
              className={`min-h-12 w-full rounded-xl border bg-charcoal-950/80 pl-10 pr-4 text-sm text-cream-50 placeholder:text-cream-300/40 transition-colors focus:outline-none focus:ring-2 ${
                errors.identifier
                  ? "border-amber-orange-500 focus:ring-amber-orange-500/35"
                  : "border-cream-100/15 hover:border-gold-400/35 focus:border-amber-orange-400 focus:ring-amber-orange-400/25"
              }`}
              {...register("identifier", {
                required: "Please enter your email address or employee ID.",
                validate: (value) => {
                  const trimmed = value.trim();
                  if (
                    EMAIL_REGEX.test(trimmed) ||
                    EMPLOYEE_ID_REGEX.test(trimmed)
                  ) {
                    return true;
                  }
                  return "Enter a valid email address or employee ID (e.g. WTR-1042).";
                },
              })}
            />
          </div>
          {errors.identifier && (
            <p
              id="identifier-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-amber-orange-400"
            >
              {errors.identifier.message}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-cream-200/90"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setIsForgotOpen(true)}
              className="text-xs font-medium text-gold-300 underline-offset-4 transition-colors hover:text-amber-orange-400 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-orange-400 cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <div className="relative mt-2">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-cream-300/60">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your shift password"
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={`min-h-12 w-full rounded-xl border bg-charcoal-950/80 pl-10 pr-12 text-sm text-cream-50 placeholder:text-cream-300/40 transition-colors focus:outline-none focus:ring-2 ${
                errors.password
                  ? "border-amber-orange-500 focus:ring-amber-orange-500/35"
                  : "border-cream-100/15 hover:border-gold-400/35 focus:border-amber-orange-400 focus:ring-amber-orange-400/25"
              }`}
              {...register("password", {
                required: "Please enter your password.",
                minLength: {
                  value: 6,
                  message: "Password must be at least 6 characters.",
                },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-cream-300/70 transition-colors hover:text-cream-50 focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {errors.password && (
            <p
              id="password-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-amber-orange-400"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember me */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <label className="group inline-flex min-h-10 cursor-pointer items-center gap-2.5 select-none">
            <input
              type="checkbox"
              className="peer sr-only"
              {...register("rememberMe")}
            />
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-amber-orange-400 ${
                rememberMe
                  ? "border-amber-orange-500 bg-amber-orange-500 text-cream-50"
                  : "border-cream-100/25 bg-charcoal-950/80 group-hover:border-gold-400/50"
              }`}
            >
              {rememberMe && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
            </span>
            <span className="text-sm text-cream-200/90">
              Keep me signed in for this week
            </span>
          </label>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Verifying Waiter Session..."
          className="mt-2"
        >
          <span>Sign In to Floor App</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Button>

        {/* Prototype Quick Demo Access */}
        <div className="rounded-2xl border border-gold-400/15 bg-charcoal-950/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-cream-300/80">
              <Sparkles className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
              <span>Demo Waiter Account</span>
            </div>
            <button
              type="button"
              onClick={handleDemoFill}
              className="rounded-lg border border-gold-400/25 bg-charcoal-850 px-2.5 py-1 text-xs font-medium text-gold-300 transition-colors hover:border-amber-orange-400/45 hover:text-cream-50 focus-visible:outline-2 focus-visible:outline-amber-orange-400 cursor-pointer"
            >
              Fill WTR-1042
            </button>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-cream-300/60">
            Prototype mode: any valid email/ID &amp; 6+ char password works. Use{" "}
            <code className="font-mono text-cream-200/85">wrongpass</code> to
            preview error handling.
          </p>
        </div>
      </form>

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
      />
    </>
  );
}
