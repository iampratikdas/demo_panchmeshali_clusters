import { apiClient } from "@/lib/api/api";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { appConfig } from "@/lib/config/env";
import { SHIFT_DEFINITIONS } from "@/lib/mock/manager-data";
import {
  getSharedStoreState,
  updateSharedStoreState,
} from "@/lib/mock/shared-store";
import {
  MOCK_CUSTOMER_PREFERENCES,
  MOCK_FREQUENTLY_TOGETHER,
  MOCK_NOTIFICATIONS,
  MOCK_POPULAR_COMBINATIONS,
  MOCK_RECOMMENDED_ADDONS,
  MOCK_WAITER_PROFILE,
} from "@/lib/mock/waiter-data";
import { resolveEffectiveEventStatus } from "@/lib/services/manager-service";
import type {
  FoodItem,
  ManagerOrder,
  RestaurantTable,
} from "@/types/manager";
import type {
  ActiveEventMenuHighlight,
  CustomerPreferenceId,
  PreferenceRecommendationItem,
  TrendingDish,
  TrendingPeriod,
  WaiterDashboardSnapshot,
  WaiterOrderRecord,
} from "@/types/waiter";

export interface StartTableOrderInput {
  tableId: string;
  customerName: string;
  foodItemId: string;
  quantity: number;
  guestNotes?: string;
}

export interface WaiterDataService {
  getDashboardSnapshot(): Promise<WaiterDashboardSnapshot>;
  getTrendingDishes(period: TrendingPeriod): Promise<TrendingDish[]>;
  getPreferenceRecommendations(
    selectedPreferences: CustomerPreferenceId[]
  ): Promise<PreferenceRecommendationItem[]>;
  getBranchTables(): Promise<RestaurantTable[]>;
  startTableOrderSession(input: StartTableOrderInput): Promise<ManagerOrder>;
  completeDiningSession(orderId: string): Promise<void>;
}

const DEFAULT_WAITER_BRANCH_ID = "br_durgapur";

function mapFoodItemToTrendingDish(
  item: FoodItem,
  ranks: Record<TrendingPeriod, number>
): TrendingDish {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    price: Math.round(item.pricePaise / 100),
    image: item.image,
    dietary: item.dietary,
    description: item.description,
    ordersByPeriod: {
      today: item.ordersToday,
      week: item.ordersWeek,
      month: item.ordersMonth,
    },
    rankByPeriod: ranks,
    popularityGrowthByPeriod: {
      today: item.ordersToday >= 30 ? "High Today" : "Popular",
      week: item.ordersWeek >= 200 ? "Weekly Hit" : "Steady",
      month: `#${ranks.month} Monthly`,
    },
    recommendationLabel:
      ranks.today <= 2
        ? "Top Guest Pick"
        : item.isDessert
          ? "Ideal Upsell"
          : undefined,
    spiceLevel: item.spiceLevel === "Hot" ? "Rich" : item.spiceLevel,
    isLowOil: item.isLowOil,
    isDessert: item.isDessert,
    isBudgetFriendly: item.isBudgetFriendly,
  };
}

function getWaiterBranchId(): string {
  const state = getSharedStoreState();
  const pratik = state.waiters.find((w) => w.id === "wtr_pratik_01");
  return pratik?.branchId ?? DEFAULT_WAITER_BRANCH_ID;
}

function getOrderableMainMenuDishes(): TrendingDish[] {
  const state = getSharedStoreState();
  const branchId = getWaiterBranchId();

  // Cross-role sync: apply branch-level overrides & exclude archived/unavailable items
  const availableItems = state.foodItems
    .filter((item) => !item.isArchived)
    .map((item) => {
      const override = state.branchFoodOverrides.find(
        (o) => o.branchId === branchId && o.foodItemId === item.id
      );
      return override
        ? {
            ...item,
            pricePaise: override.pricePaise,
            availability: override.availability,
          }
        : item;
    })
    .filter((item) => item.availability === "available");

  const byToday = [...availableItems].sort(
    (a, b) => b.ordersToday - a.ordersToday
  );
  const byWeek = [...availableItems].sort(
    (a, b) => b.ordersWeek - a.ordersWeek
  );
  const byMonth = [...availableItems].sort(
    (a, b) => b.ordersMonth - a.ordersMonth
  );

  return availableItems.map((item) =>
    mapFoodItemToTrendingDish(item, {
      today: byToday.findIndex((d) => d.id === item.id) + 1,
      week: byWeek.findIndex((d) => d.id === item.id) + 1,
      month: byMonth.findIndex((d) => d.id === item.id) + 1,
    })
  );
}

function matchesPreference(
  dish: TrendingDish,
  preference: CustomerPreferenceId
): boolean {
  switch (preference) {
    case "vegetarian":
      return dish.dietary === "veg";
    case "non-spicy":
      return dish.spiceLevel === "Mild";
    case "low-oil":
      return Boolean(dish.isLowOil);
    case "desserts":
      return Boolean(dish.isDessert);
    case "budget-friendly":
      return Boolean(dish.isBudgetFriendly) || dish.price <= 320;
    default:
      return false;
  }
}

function buildMatchReason(matched: CustomerPreferenceId[]): string {
  const labels: Record<CustomerPreferenceId, string> = {
    vegetarian: "100% Vegetarian",
    "non-spicy": "Mild flavor profile",
    "low-oil": "Light / low-oil preparation",
    desserts: "Dessert favorite",
    "budget-friendly": "High-value pricing",
  };
  return matched.map((id) => labels[id]).join(" · ");
}

/**
 * Frontend-only mock waiter service synchronized with shared Manager state.
 */
class MockWaiterService implements WaiterDataService {
  async getDashboardSnapshot(): Promise<WaiterDashboardSnapshot> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const state = getSharedStoreState();
    const branchId = getWaiterBranchId();
    const branch =
      state.branches.find((b) => b.id === branchId) ?? state.branches[0];

    const pratikProfile = state.waiters.find((w) => w.id === "wtr_pratik_01");
    const activeAssignments = state.assignments.filter(
      (a) =>
        a.branchId === branchId &&
        a.waiterId === "wtr_pratik_01" &&
        a.status === "Active"
    );
    const primaryShift = activeAssignments[0];
    const shiftDef = primaryShift
      ? SHIFT_DEFINITIONS.find((s) => s.name === primaryShift.shiftType)
      : undefined;

    const syncedWaiter = {
      ...MOCK_WAITER_PROFILE,
      name: pratikProfile?.name ?? MOCK_WAITER_PROFILE.name,
      employeeId: pratikProfile?.employeeId ?? MOCK_WAITER_PROFILE.employeeId,
      shift: primaryShift
        ? {
            shiftName: shiftDef?.label ?? `${primaryShift.shiftType} Shift`,
            timing:
              shiftDef?.displayTiming ??
              `${primaryShift.startTime} – ${primaryShift.endTime}`,
            assignedTables: primaryShift.zone,
            status:
              pratikProfile?.availabilityStatus === "Available"
                ? ("On Duty" as const)
                : ("Break" as const),
          }
        : MOCK_WAITER_PROFILE.shift,
    };

    const branchOrders = state.orders.filter((o) => o.branchId === branchId);

    const syncedOrders: WaiterOrderRecord[] = branchOrders.map((order) => {
      const latestDiscount = order.discounts[0];
      return {
        id: order.id,
        tableNumber: order.tableNumber.startsWith("Table")
          ? order.tableNumber
          : `Table ${order.tableNumber.replace(/^T-/, "")}`,
        itemsCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
        totalAmount: Math.round(order.totalPaise / 100),
        discountAppliedLabel: latestDiscount
          ? latestDiscount.type === "percentage"
            ? `${latestDiscount.value}% Manager Discount`
            : `₹${Math.round(latestDiscount.discountAmountPaise / 100)} Manager Discount`
          : undefined,
        submittedAt: new Date(order.createdAt).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        status: order.status,
        guestNotes: order.guestNotes,
      };
    });

    const activeEvents: ActiveEventMenuHighlight[] = state.events
      .filter(
        (ev) =>
          ev.branchId === branchId &&
          resolveEffectiveEventStatus(ev) === "Active"
      )
      .map((ev) => ({
        eventId: ev.id,
        eventName: ev.name,
        eventType: ev.eventType,
        items: state.eventMenuItems
          .filter(
            (mi) => mi.eventId === ev.id && mi.availability === "available"
          )
          .map((mi) => ({
            id: mi.id,
            name: mi.name,
            category: mi.category,
            price: Math.round(mi.pricePaise / 100),
            dietary: mi.dietary,
            image: mi.image,
          })),
      }));

    return {
      restaurant: {
        id: state.restaurant.id,
        name: state.restaurant.name,
        branch: branch?.name ?? state.restaurant.branch,
        currencySymbol: state.restaurant.currencySymbol,
        floorZoneCount: 4,
      },
      waiter: syncedWaiter,
      notifications: MOCK_NOTIFICATIONS.map((item) => ({ ...item })),
      stats: {
        activeOrders: branchOrders.filter((o) => o.status !== "Served").length,
        awaitingManagerConfirmation: branchOrders.filter(
          (o) => o.status === "Pending"
        ).length,
        recentlySubmitted: branchOrders.length + 10,
        avgPrepMinutes: 13,
      },
      recentOrders: syncedOrders,
      activeEvents,
      popularCombinations: MOCK_POPULAR_COMBINATIONS.map((c) => ({ ...c })),
      frequentlyOrderedTogether: MOCK_FREQUENTLY_TOGETHER.map((f) => ({
        ...f,
      })),
      recommendedAddons: MOCK_RECOMMENDED_ADDONS.map((a) => ({ ...a })),
      preferenceOptions: MOCK_CUSTOMER_PREFERENCES.map((p) => ({ ...p })),
    };
  }

  async getTrendingDishes(period: TrendingPeriod): Promise<TrendingDish[]> {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return getOrderableMainMenuDishes().sort(
      (a, b) => b.ordersByPeriod[period] - a.ordersByPeriod[period]
    );
  }

  async getPreferenceRecommendations(
    selectedPreferences: CustomerPreferenceId[]
  ): Promise<PreferenceRecommendationItem[]> {
    if (selectedPreferences.length === 0) {
      return [];
    }

    const orderable = getOrderableMainMenuDishes();
    const scored = orderable
      .map((dish) => {
        const matched = selectedPreferences.filter((pref) =>
          matchesPreference(dish, pref)
        );
        return { dish, matched };
      })
      .filter((entry) => entry.matched.length > 0)
      .sort((a, b) => {
        if (b.matched.length !== a.matched.length) {
          return b.matched.length - a.matched.length;
        }
        return b.dish.ordersByPeriod.today - a.dish.ordersByPeriod.today;
      });

    return scored.map(({ dish, matched }) => ({
      dishId: dish.id,
      name: dish.name,
      category: dish.category,
      price: dish.price,
      dietary: dish.dietary,
      image: dish.image,
      matchReason: buildMatchReason(matched),
      matchedPreferences: matched,
    }));
  }

  async getBranchTables(): Promise<RestaurantTable[]> {
    const state = getSharedStoreState();
    const branchId = getWaiterBranchId();
    // Archived tables never appear in Waiter table selection
    return state.tables.filter(
      (t) => t.branchId === branchId && !t.isArchived
    );
  }

  async startTableOrderSession(
    input: StartTableOrderInput
  ): Promise<ManagerOrder> {
    const state = getSharedStoreState();
    const branchId = getWaiterBranchId();
    const table = state.tables.find(
      (t) => t.id === input.tableId && t.branchId === branchId && !t.isArchived
    );

    if (!table) {
      throw new Error("Selected table is not available in this branch.");
    }
    if (table.status !== "available") {
      throw new Error(
        `Table ${table.tableNumber} is currently "${table.status.replaceAll("_", " ")}" and cannot accept a new dining session.`
      );
    }

    const food = state.foodItems.find(
      (f) => f.id === input.foodItemId && !f.isArchived
    );
    if (!food) {
      throw new Error("Selected dish is no longer on the menu.");
    }
    const override = state.branchFoodOverrides.find(
      (o) => o.branchId === branchId && o.foodItemId === food.id
    );
    const unitPricePaise = override?.pricePaise ?? food.pricePaise;
    const availability = override?.availability ?? food.availability;
    if (availability !== "available") {
      throw new Error(`${food.name} is currently unavailable at this branch.`);
    }

    const qty = Math.max(1, Math.round(input.quantity));
    const subtotalPaise = unitPricePaise * qty;
    const taxPaise = Math.round(
      (subtotalPaise * state.restaurant.taxRatePercent) / 100
    );
    const totalPaise = subtotalPaise + taxPaise;
    const orderId = `ORD-${Math.floor(4900 + (Date.now() % 900))}`;

    const newOrder: ManagerOrder = {
      id: orderId,
      branchId,
      tableId: table.id,
      customerId: "cust_arjun",
      customerName: input.customerName.trim() || "Walk-in Guest",
      tableNumber: table.tableNumber,
      waiterId: "wtr_pratik_01",
      waiterName: "Pratik Das",
      items: [
        {
          id: `oi_${Date.now()}`,
          foodItemId: food.id,
          name: food.name,
          quantity: qty,
          unitPricePaise,
          customizations: [],
          dietary: food.dietary,
        },
      ],
      subtotalPaise,
      discountAmountPaise: 0,
      taxPaise,
      totalPaise,
      status: "Pending",
      diningSessionActive: true,
      createdAt: new Date().toISOString(),
      guestNotes: input.guestNotes?.trim() || undefined,
      discounts: [],
    };

    updateSharedStoreState((s) => ({
      ...s,
      tables: s.tables.map((t) =>
        t.id === table.id
          ? { ...t, status: "occupied", activeOrderId: orderId }
          : t
      ),
      orders: [newOrder, ...s.orders],
      activities: [
        {
          id: `act_${Date.now()}`,
          branchId,
          action: "Waiter Started Table Order",
          detail: `Pratik Das seated ${newOrder.customerName} at ${table.tableNumber} (${orderId}).`,
          timestamp: new Date().toISOString(),
          category: "table",
        },
        ...s.activities,
      ],
    }));

    return newOrder;
  }

  async completeDiningSession(orderId: string): Promise<void> {
    const state = getSharedStoreState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    updateSharedStoreState((s) => ({
      ...s,
      orders: s.orders.map((o) =>
        o.id === orderId
          ? { ...o, status: "Served", diningSessionActive: false }
          : o
      ),
      // Rule: When customer leaves, table transitions to Cleaning (not immediately Available)
      tables: s.tables.map((t) =>
        t.id === order.tableId
          ? { ...t, status: "cleaning", activeOrderId: undefined }
          : t
      ),
      activities: [
        {
          id: `act_${Date.now()}`,
          branchId: order.branchId,
          action: "Dining Session Ended",
          detail: `${order.tableNumber} transitioned to Cleaning after #${orderId} completed.`,
          timestamp: new Date().toISOString(),
          category: "table",
        },
        ...s.activities,
      ],
    }));
  }
}

/**
 * Future Go backend waiter service using centralized apiClient.
 */
class ApiWaiterService implements WaiterDataService {
  async getDashboardSnapshot(): Promise<WaiterDashboardSnapshot> {
    const response = await apiClient.get<WaiterDashboardSnapshot>(
      API_ENDPOINTS.waiter.dashboard
    );
    return response.data;
  }

  async getTrendingDishes(period: TrendingPeriod): Promise<TrendingDish[]> {
    const response = await apiClient.get<TrendingDish[]>(
      API_ENDPOINTS.trending.byPeriod(period)
    );
    return response.data;
  }

  async getPreferenceRecommendations(
    selectedPreferences: CustomerPreferenceId[]
  ): Promise<PreferenceRecommendationItem[]> {
    const response = await apiClient.post<PreferenceRecommendationItem[]>(
      API_ENDPOINTS.recommendations.byPreferences,
      { preferences: selectedPreferences }
    );
    return response.data;
  }

  async getBranchTables(): Promise<RestaurantTable[]> {
    const res = await apiClient.get<RestaurantTable[]>(
      API_ENDPOINTS.manager.tables.list(DEFAULT_WAITER_BRANCH_ID)
    );
    return res.data;
  }

  async startTableOrderSession(
    input: StartTableOrderInput
  ): Promise<ManagerOrder> {
    const res = await apiClient.post<ManagerOrder>(
      API_ENDPOINTS.orders.create,
      input
    );
    return res.data;
  }

  async completeDiningSession(orderId: string): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.orders.byId(orderId), {
      status: "Served",
      diningSessionActive: false,
    });
  }
}

let cachedWaiterService: WaiterDataService | null = null;

export function getWaiterService(): WaiterDataService {
  if (!cachedWaiterService) {
    cachedWaiterService =
      appConfig.authMode === "api"
        ? new ApiWaiterService()
        : new MockWaiterService();
  }
  return cachedWaiterService;
}
