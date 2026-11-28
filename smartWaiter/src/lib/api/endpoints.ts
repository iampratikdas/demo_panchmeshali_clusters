export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    refresh: "/auth/refresh",
    session: "/auth/session",
  },
  waiter: {
    profile: "/waiter/profile",
    dashboard: "/waiter/dashboard",
    shift: "/waiter/shift",
    specials: "/waiter/specials",
  },
  food: {
    list: "/food/items",
    detail: (id: string) => `/food/items/${id}`,
    categories: "/food/categories",
  },
  trending: {
    byPeriod: (period: "today" | "week" | "month") =>
      `/trending?period=${period}`,
  },
  recommendations: {
    combinations: "/recommendations/combinations",
    frequentlyTogether: "/recommendations/frequently-together",
    addons: "/recommendations/addons",
    byPreferences: "/recommendations/preferences",
  },
  orders: {
    summary: "/orders/summary",
    recent: "/orders/recent",
    active: "/orders/active",
    create: "/orders",
    byId: (id: string) => `/orders/${id}`,
  },
  notifications: {
    list: "/notifications",
    markRead: (id: string) => `/notifications/${id}/read`,
    markAllRead: "/notifications/read-all",
  },
} as const;
