"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { getAuthService } from "@/lib/auth/auth-service";
import { clearStoredRole } from "@/lib/auth/role-service";
import {
  clearStoredToken,
  extractProfileFromPayload,
} from "@/lib/auth/token";
import type {
  AuthStatus,
  LoginCredentials,
  WaiterProfile,
} from "@/types/auth";

interface AuthContextValue {
  status: AuthStatus;
  user: WaiterProfile | null;
  expiresAt: number | null;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const PUBLIC_GUEST_ROUTES = new Set(["/", "/login"]);

function isProtectedRoute(pathname: string): boolean {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/waiter") ||
    pathname.startsWith("/manager") ||
    pathname.startsWith("/customer")
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const authService = useMemo(() => getAuthService(), []);

  const [status, setStatus] = useState<AuthStatus>("initializing");
  const [user, setUser] = useState<WaiterProfile | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const syncSessionFromStorage = useCallback(() => {
    const result = authService.validateStoredSession();

    if (result.valid) {
      setUser(extractProfileFromPayload(result.payload));
      setExpiresAt(result.payload.exp);
      setStatus("authenticated");
      return { valid: true as const, reason: null };
    }

    clearStoredToken();
    setUser(null);
    setExpiresAt(null);
    setStatus("unauthenticated");

    if (result.reason === "expired") {
      setSessionNotice("Your shift session expired. Please sign in again.");
    } else if (result.reason === "malformed") {
      setSessionNotice(
        "Your session could not be verified and was cleared. Please sign in."
      );
    }

    return { valid: false as const, reason: result.reason };
  }, [authService]);

  // Client-only initialization: never touches localStorage during SSR
  useEffect(() => {
    let active = true;

    const initialize = () => {
      if (!active) return;
      const check = syncSessionFromStorage();

      // If token was expired or malformed on initialization, ensure redirect to /login
      if (
        !check.valid &&
        (check.reason === "expired" || check.reason === "malformed")
      ) {
        if (pathname !== "/login") {
          router.replace("/login");
        }
      }
    };

    const rafOrMicrotask = Promise.resolve().then(initialize);
    void rafOrMicrotask;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === "smart_waiter_auth_token") {
        syncSessionFromStorage();
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Route synchronization whenever status or pathname changes
  useEffect(() => {
    if (status === "initializing") return;

    if (status === "authenticated" && PUBLIC_GUEST_ROUTES.has(pathname)) {
      router.replace("/dashboard");
      return;
    }

    if (status === "unauthenticated" && isProtectedRoute(pathname)) {
      router.replace("/login");
    }
  }, [status, pathname, router]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      setSessionNotice(null);
      const response = await authService.login(credentials);
      setUser(response.user);
      setExpiresAt(response.expiresAt);
      setStatus("authenticated");
      router.push("/dashboard");
    },
    [authService, router]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    clearStoredRole();
    setUser(null);
    setExpiresAt(null);
    setSessionNotice(null);
    setStatus("unauthenticated");
    router.replace("/login");
  }, [authService, router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      expiresAt,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
    }),
    [
      status,
      user,
      expiresAt,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
