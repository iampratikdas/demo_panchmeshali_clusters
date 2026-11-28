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
  manager: {
    dashboard: "/manager/dashboard",
    food: {
      list: "/manager/food",
      create: "/manager/food",
      detail: (foodId: string) => `/manager/food/${foodId}`,
      update: (foodId: string) => `/manager/food/${foodId}`,
      availability: (foodId: string) =>
        `/manager/food/${foodId}/availability`,
      archive: (foodId: string) => `/manager/food/${foodId}`,
    },
    events: {
      list: "/manager/events",
      create: "/manager/events",
      detail: (eventId: string) => `/manager/events/${eventId}`,
      update: (eventId: string) => `/manager/events/${eventId}`,
      status: (eventId: string) => `/manager/events/${eventId}/status`,
      remove: (eventId: string) => `/manager/events/${eventId}`,
      menuList: (eventId: string) => `/manager/events/${eventId}/menu`,
      menuAdd: (eventId: string) => `/manager/events/${eventId}/menu`,
      menuUpdate: (eventId: string, itemId: string) =>
        `/manager/events/${eventId}/menu/${itemId}`,
      menuRemove: (eventId: string, itemId: string) =>
        `/manager/events/${eventId}/menu/${itemId}`,
    },
    assignments: {
      waiters: "/manager/waiters",
      list: "/manager/assignments",
      create: "/manager/assignments",
      update: (assignmentId: string) => `/manager/assignments/${assignmentId}`,
      remove: (assignmentId: string) => `/manager/assignments/${assignmentId}`,
      conflicts: "/manager/assignments/conflicts",
    },
    customers: {
      list: "/manager/customers",
      detail: (customerId: string) => `/manager/customers/${customerId}`,
      analytics: (customerId: string) =>
        `/manager/customers/${customerId}/analytics`,
      dining: "/manager/customers/dining",
    },
    orders: {
      active: "/manager/orders/active",
      detail: (orderId: string) => `/manager/orders/${orderId}`,
      applyDiscount: (orderId: string) =>
        `/manager/orders/${orderId}/discounts`,
      discountHistory: (orderId: string) =>
        `/manager/orders/${orderId}/discounts`,
    },
    whatsapp: {
      campaigns: "/manager/whatsapp/campaigns",
      createCampaign: "/manager/whatsapp/campaigns",
      audience: "/manager/whatsapp/audience",
      preview: (campaignId: string) =>
        `/manager/whatsapp/campaigns/${campaignId}/preview`,
      schedule: (campaignId: string) =>
        `/manager/whatsapp/campaigns/${campaignId}/schedule`,
      simulateSend: (campaignId: string) =>
        `/manager/whatsapp/campaigns/${campaignId}/simulate-send`,
    },
    branches: {
      list: "/manager/branches",
      create: "/manager/branches",
      detail: (branchId: string) => `/manager/branches/${branchId}`,
      update: (branchId: string) => `/manager/branches/${branchId}`,
      status: (branchId: string) => `/manager/branches/${branchId}/status`,
    },
    tables: {
      list: (branchId: string) => `/manager/tables?branchId=${branchId}`,
      create: "/manager/tables",
      detail: (tableId: string) => `/manager/tables/${tableId}`,
      update: (tableId: string) => `/manager/tables/${tableId}`,
      status: (tableId: string) => `/manager/tables/${tableId}/status`,
      archive: (tableId: string) => `/manager/tables/${tableId}`,
      overview: (branchId: string) =>
        `/manager/tables/overview?branchId=${branchId}`,
    },
  },
} as const;
