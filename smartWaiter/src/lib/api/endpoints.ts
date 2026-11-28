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
  restaurants: {
    list: "/restaurants",
    nearby: (latitude: number, longitude: number) =>
      `/restaurants/nearby?latitude=${latitude}&longitude=${longitude}`,
    detail: (restaurantId: string) => `/restaurants/${restaurantId}`,
    branches: (restaurantId: string) =>
      `/restaurants/${restaurantId}/branches`,
    branchDetail: (branchId: string) => `/branches/${branchId}`,
  },
  customer: {
    menu: {
      list: (branchId: string) => `/customer/menu?branchId=${branchId}`,
      categories: (branchId: string) =>
        `/customer/menu/categories?branchId=${branchId}`,
      detail: (foodId: string, branchId: string) =>
        `/customer/menu/${foodId}?branchId=${branchId}`,
      trending: (branchId: string, period: "today" | "week" | "month") =>
        `/customer/menu/trending?branchId=${branchId}&period=${period}`,
      recommendations: (branchId: string) =>
        `/customer/menu/recommendations?branchId=${branchId}`,
      addons: (foodId: string, branchId: string) =>
        `/customer/menu/${foodId}/addons?branchId=${branchId}`,
    },
    events: {
      list: (branchId: string) => `/customer/events?branchId=${branchId}`,
      detail: (eventId: string) => `/customer/events/${eventId}`,
      menu: (eventId: string) => `/customer/events/${eventId}/menu`,
    },
    cart: {
      get: (branchId: string) => `/customer/cart?branchId=${branchId}`,
      addItem: "/customer/cart/items",
      updateItem: (itemId: string) => `/customer/cart/items/${itemId}`,
      removeItem: (itemId: string) => `/customer/cart/items/${itemId}`,
    },
    orders: {
      create: "/customer/orders",
      list: "/customer/orders",
      active: "/customer/orders/active",
      detail: (orderId: string) => `/customer/orders/${orderId}`,
      cancel: (orderId: string) => `/customer/orders/${orderId}/cancel`,
      reorder: (orderId: string) => `/customer/orders/${orderId}/reorder`,
    },
    ai: {
      chat: "/customer/ai/chat",
      transcribe: "/customer/ai/voice/transcribe",
      synthesize: "/customer/ai/voice/synthesize",
      conversations: "/customer/ai/conversations",
      conversationDetail: (conversationId: string) =>
        `/customer/ai/conversations/${conversationId}`,
    },
    reviews: {
      list: (foodId?: string) =>
        foodId ? `/customer/reviews?foodId=${foodId}` : "/customer/reviews",
      create: "/customer/reviews",
      update: (reviewId: string) => `/customer/reviews/${reviewId}`,
    },
    complaints: {
      list: "/customer/complaints",
      create: "/customer/complaints",
      detail: (complaintId: string) => `/customer/complaints/${complaintId}`,
    },
    payments: {
      forOrder: (orderId: string) => `/customer/orders/${orderId}/payment`,
      createIntent: (orderId: string) =>
        `/customer/orders/${orderId}/payment-intent`,
      confirm: (paymentId: string) => `/customer/payments/${paymentId}/confirm`,
      detail: (paymentId: string) => `/customer/payments/${paymentId}`,
      receipt: (paymentId: string) => `/customer/payments/${paymentId}/receipt`,
    },
    vouchers: {
      list: (branchId: string) => `/customer/vouchers?branchId=${branchId}`,
      validate: "/customer/vouchers/validate",
      applyToOrder: (orderId: string) =>
        `/customer/orders/${orderId}/apply-voucher`,
      removeFromOrder: (orderId: string) =>
        `/customer/orders/${orderId}/voucher`,
    },
    profile: {
      get: "/customer/profile",
      update: "/customer/profile",
      preferences: "/customer/profile/preferences",
    },
  },
} as const;
