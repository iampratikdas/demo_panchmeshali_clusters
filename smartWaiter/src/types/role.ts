export type AppRole = "waiter" | "manager" | "customer";

export interface RoleOption {
  id: AppRole;
  title: string;
  subtitle: string;
  description: string;
  available: boolean;
  badge?: string;
  defaultRoute: string;
}
