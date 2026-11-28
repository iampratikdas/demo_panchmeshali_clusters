import type { AppRole, RoleOption } from "@/types/role";

const ROLE_STORAGE_KEY = "smart_waiter_selected_role";

export const DEFAULT_ROLE: AppRole = "waiter";

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "waiter",
    title: "Waiter",
    subtitle: "Floor & Table Service",
    description:
      "Browse trending dishes, deliver AI-assisted pairings, customize guest orders, and sync with the kitchen.",
    available: true,
    badge: "Default",
    defaultRoute: "/waiter",
  },
  {
    id: "manager",
    title: "Manager",
    subtitle: "Kitchen, Menu & Operations",
    description:
      "Manage food menus, festivals & events, waiter shift schedules, dining customers, order discounts, and WhatsApp broadcasts.",
    available: true,
    badge: "Active",
    defaultRoute: "/manager",
  },
  {
    id: "customer",
    title: "Customer",
    subtitle: "Self-Service Dining",
    description:
      "Discover nearby branches, browse live menus & festivals, customize orders, chat with the AI food assistant, and pay seamlessly.",
    available: true,
    badge: "Active",
    defaultRoute: "/customer",
  },
];

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

export function isValidAppRole(value: unknown): value is AppRole {
  return value === "waiter" || value === "manager" || value === "customer";
}

export function getStoredRole(): AppRole | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return isValidAppRole(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function setStoredRole(role: AppRole): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage restriction errors safely
  }
}

export function clearStoredRole(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ROLE_STORAGE_KEY);
  } catch {
    // Ignore storage restriction errors safely
  }
}

export function getRoleOption(role: AppRole): RoleOption {
  return ROLE_OPTIONS.find((opt) => opt.id === role) ?? ROLE_OPTIONS[0];
}

export function getRoleRoute(role: AppRole): string {
  return getRoleOption(role).defaultRoute;
}
