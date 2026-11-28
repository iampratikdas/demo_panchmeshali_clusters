export type WaiterRole = "waiter" | "lead_waiter" | "shift_captain";

export interface WaiterProfile {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: WaiterRole;
  section?: string;
}

export interface AuthTokenPayload {
  sub: string;
  employeeId: string;
  name: string;
  email: string;
  role: WaiterRole;
  iss: string;
  iat: number;
  exp: number;
}

export interface LoginCredentials {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthResponse {
  token: string;
  expiresAt: number;
  user: WaiterProfile;
}

export type AuthStatus =
  | "initializing"
  | "authenticated"
  | "unauthenticated";

export interface AuthError {
  code: "INVALID_CREDENTIALS" | "TOKEN_EXPIRED" | "TOKEN_INVALID" | "NETWORK_ERROR";
  message: string;
}

export type TokenValidationResult =
  | { valid: true; payload: AuthTokenPayload }
  | { valid: false; reason: "missing" | "malformed" | "expired" };
