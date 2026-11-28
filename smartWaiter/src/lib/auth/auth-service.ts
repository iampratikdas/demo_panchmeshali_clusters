import { appConfig } from "@/lib/config/env";
import {
  buildMockSessionToken,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  validateToken,
} from "@/lib/auth/token";
import type {
  AuthResponse,
  LoginCredentials,
  TokenValidationResult,
  WaiterProfile,
} from "@/types/auth";

export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthResponse>;
  logout(): Promise<void>;
  validateStoredSession(): TokenValidationResult;
}

const STANDARD_SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8-hour waiter shift
const EXTENDED_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days when Remember Me is checked

const DEMO_WAITERS: Record<string, WaiterProfile> = {
  "elena.vance@smartwaiter.app": {
    id: "usr_wtr_1042",
    employeeId: "WTR-1042",
    name: "Elena Vance",
    email: "elena.vance@smartwaiter.app",
    role: "lead_waiter",
    section: "Main Dining · Tables 1–12",
  },
  "wtr-1042": {
    id: "usr_wtr_1042",
    employeeId: "WTR-1042",
    name: "Elena Vance",
    email: "elena.vance@smartwaiter.app",
    role: "lead_waiter",
    section: "Main Dining · Tables 1–12",
  },
  "marcus.chen@smartwaiter.app": {
    id: "usr_wtr_2088",
    employeeId: "WTR-2088",
    name: "Marcus Chen",
    email: "marcus.chen@smartwaiter.app",
    role: "waiter",
    section: "Chef's Patio · Tables 14–22",
  },
  "wtr-2088": {
    id: "usr_wtr_2088",
    employeeId: "WTR-2088",
    name: "Marcus Chen",
    email: "marcus.chen@smartwaiter.app",
    role: "waiter",
    section: "Chef's Patio · Tables 14–22",
  },
};

function deriveWaiterProfile(identifier: string): WaiterProfile {
  const normalized = identifier.trim().toLowerCase();
  if (DEMO_WAITERS[normalized]) {
    return DEMO_WAITERS[normalized];
  }

  const isEmail = normalized.includes("@");
  const rawName = isEmail ? normalized.split("@")[0] : normalized;
  const formattedName = rawName
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();

  const employeeId = isEmail
    ? `WTR-${Math.abs(
        Array.from(normalized).reduce((acc, c) => acc + c.charCodeAt(0), 0)
      )
        .toString()
        .padStart(4, "0")
        .slice(0, 4)}`
    : identifier.trim().toUpperCase();

  return {
    id: `usr_${normalized.replace(/[^a-z0-9]/g, "_").slice(0, 20)}`,
    employeeId,
    name: formattedName || "Floor Specialist",
    email: isEmail ? normalized : `${normalized}@smartwaiter.app`,
    role: "waiter",
  };
}

export class AuthServiceError extends Error {
  public readonly code: "INVALID_CREDENTIALS" | "NETWORK_ERROR";

  constructor(
    code: "INVALID_CREDENTIALS" | "NETWORK_ERROR",
    message: string
  ) {
    super(message);
    this.name = "AuthServiceError";
    this.code = code;
  }
}

/**
 * Frontend-only mock authentication service.
 * Simulates async latency and token issuance without hardcoding static tokens.
 */
class MockAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const identifier = credentials.identifier.trim();
    const password = credentials.password;

    // Realistic network delay for loading state feedback
    await new Promise((resolve) => setTimeout(resolve, 900));

    // Allow deterministic error simulation for QA/testing
    if (
      identifier.toLowerCase() === "locked@smartwaiter.app" ||
      identifier.toUpperCase() === "WTR-0000" ||
      password === "wrongpass" ||
      password === "error123"
    ) {
      throw new AuthServiceError(
        "INVALID_CREDENTIALS",
        "Invalid email, employee ID, or password. Please check your shift credentials."
      );
    }

    const user = deriveWaiterProfile(identifier);
    const ttlMs = credentials.rememberMe
      ? EXTENDED_SESSION_TTL_MS
      : STANDARD_SESSION_TTL_MS;

    const { token, expiresAt } = buildMockSessionToken(user, ttlMs);
    setStoredToken(token, credentials.rememberMe);

    return {
      token,
      expiresAt,
      user,
    };
  }

  async logout(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    clearStoredToken();
  }

  validateStoredSession(): TokenValidationResult {
    const token = getStoredToken();
    const result = validateToken(token);
    if (!result.valid && result.reason !== "missing") {
      clearStoredToken();
    }
    return result;
  }
}

/**
 * Future Go backend authentication service adapter.
 * Connects to `${appConfig.apiBaseUrl}/auth/login` when NEXT_PUBLIC_AUTH_MODE=api.
 */
class GoApiAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await fetch(`${appConfig.apiBaseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: credentials.identifier.trim(),
        password: credentials.password,
        remember_me: credentials.rememberMe,
      }),
    });

    if (!response.ok) {
      throw new AuthServiceError(
        "INVALID_CREDENTIALS",
        "Authentication failed. Verify your credentials and try again."
      );
    }

    const data = (await response.json()) as AuthResponse;
    setStoredToken(data.token, credentials.rememberMe);
    return data;
  }

  async logout(): Promise<void> {
    clearStoredToken();
  }

  validateStoredSession(): TokenValidationResult {
    const token = getStoredToken();
    const result = validateToken(token);
    if (!result.valid && result.reason !== "missing") {
      clearStoredToken();
    }
    return result;
  }
}

let cachedService: AuthService | null = null;

export function getAuthService(): AuthService {
  if (!cachedService) {
    cachedService =
      appConfig.authMode === "api"
        ? new GoApiAuthService()
        : new MockAuthService();
  }
  return cachedService;
}
