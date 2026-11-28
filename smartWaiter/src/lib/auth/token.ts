import type {
  AuthTokenPayload,
  TokenValidationResult,
  WaiterProfile,
} from "@/types/auth";

const TOKEN_STORAGE_KEY = "smart_waiter_auth_token";
const REMEMBER_STORAGE_KEY = "smart_waiter_remember_me";
const EXPECTED_ISSUER = "smart-waiter-auth";
const TOKEN_PREFIX = "sw_v1.";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function encodeBase64Url(input: string): string {
  if (!isBrowser()) return "";
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64Url(input: string): string | null {
  if (!isBrowser()) return null;
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + "=".repeat(padLength);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Generates a dynamically signed-looking mock session token on the client.
 * Never uses a hardcoded secret or static token string.
 */
export function buildMockSessionToken(
  user: WaiterProfile,
  ttlMs: number
): { token: string; expiresAt: number } {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + ttlMs;

  const header = encodeBase64Url(
    JSON.stringify({ alg: "MOCK-HS256", typ: "SW-SESSION" })
  );

  const payload: AuthTokenPayload = {
    sub: user.id,
    employeeId: user.employeeId,
    name: user.name,
    email: user.email,
    role: user.role,
    iss: EXPECTED_ISSUER,
    iat: issuedAt,
    exp: expiresAt,
  };

  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const nonce =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 18);

  return {
    token: `${TOKEN_PREFIX}${header}.${encodedPayload}.${nonce}`,
    expiresAt,
  };
}

export function getStoredToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string, rememberMe: boolean): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(REMEMBER_STORAGE_KEY, rememberMe ? "1" : "0");
  } catch {
    // Ignore storage quota / privacy mode failures safely
  }
}

export function clearStoredToken(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(REMEMBER_STORAGE_KEY);
  } catch {
    // Ignore storage errors safely
  }
}

export function getRememberMePreference(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(REMEMBER_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function isValidPayloadShape(data: unknown): data is AuthTokenPayload {
  if (!data || typeof data !== "object") return false;
  const record = data as Record<string, unknown>;
  return (
    typeof record.sub === "string" &&
    record.sub.length > 0 &&
    typeof record.employeeId === "string" &&
    record.employeeId.length > 0 &&
    typeof record.name === "string" &&
    record.name.length > 0 &&
    typeof record.email === "string" &&
    record.email.length > 0 &&
    (record.role === "waiter" ||
      record.role === "lead_waiter" ||
      record.role === "shift_captain") &&
    record.iss === EXPECTED_ISSUER &&
    typeof record.iat === "number" &&
    typeof record.exp === "number"
  );
}

/**
 * Validates token structure, required claims, issuer, and expiration.
 * Never assumes the mere presence of a token means it is valid.
 */
export function validateToken(token: string | null): TokenValidationResult {
  if (!token || typeof token !== "string" || token.trim().length === 0) {
    return { valid: false, reason: "missing" };
  }

  if (!token.startsWith(TOKEN_PREFIX)) {
    return { valid: false, reason: "malformed" };
  }

  const rawBody = token.slice(TOKEN_PREFIX.length);
  const segments = rawBody.split(".");
  if (segments.length !== 3 || segments.some((seg) => seg.length === 0)) {
    return { valid: false, reason: "malformed" };
  }

  const decodedPayload = decodeBase64Url(segments[1]);
  if (!decodedPayload) {
    return { valid: false, reason: "malformed" };
  }

  try {
    const parsed: unknown = JSON.parse(decodedPayload);
    if (!isValidPayloadShape(parsed)) {
      return { valid: false, reason: "malformed" };
    }

    if (parsed.exp <= Date.now() || parsed.iat > Date.now() + 60_000) {
      return { valid: false, reason: "expired" };
    }

    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: "malformed" };
  }
}

export function extractProfileFromPayload(
  payload: AuthTokenPayload
): WaiterProfile {
  return {
    id: payload.sub,
    employeeId: payload.employeeId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
  };
}
