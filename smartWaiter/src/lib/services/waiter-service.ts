import { apiClient } from "@/lib/api/api";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { appConfig } from "@/lib/config/env";
import { SHIFT_DEFINITIONS } from "@/lib/mock/manager-data";
import { getSharedStoreState } from "@/lib/mock/shared-store";
import {
  MOCK_CUSTOMER_PREFERENCES,
  MOCK_FREQUENTLY_TOGETHER,
  MOCK_NOTIFICATIONS,
  MOCK_POPULAR_COMBINATIONS,
  MOCK_RECOMMENDED_ADDONS,
  MOCK_WAITER_PROFILE,
} from "@/lib/mock/waiter-data";
import { resolveEffectiveEventStatus } from "@/lib/services/manager-service";
import type { FoodItem } from "@/types/manager";
import type {
  ActiveEventMenuHighlight,
  CustomerPreferenceId,
  PreferenceRecommendationItem,
  TrendingDish,
  TrendingPeriod,
  WaiterDashboardSnapshot,
  WaiterOrderRecord,
} from "@/types/waiter";

export interface WaiterDataService {
  getDashboardSnapshot(): Promise<WaiterDashboardSnapshot>;
  getTrendingDishes(period: TrendingPeriod): Promise<TrendingDish[]>;
  getPreferenceRecommendations(
    selectedPreferences: CustomerPreferenceId[]
  ): Promise<PreferenceRecommendationItem[]>;
}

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
      ranks.today <= 2 ? "Top Guest Pick" : item.isDessert ? "Ideal Upsell" : undefined,
    spiceLevel: item.spiceLevel === "Hot" ? "Rich" : item.spiceLevel,
    isLowOil: item.isLowOil,
    isDessert: item.isDessert,
    isBudgetFriendly: item.isBudgetFriendly,
  };
}

function getOrderableMainMenuDishes(): TrendingDish[] {
  const state = getSharedStoreState();
  // Cross-role sync: exclude archived, unavailable, or disabled items managed in Manager Portal
  const availableItems = state.foodItems.filter(
    (item) => !item.isArchived && item.availability === "available"
  );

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
    await new Promise((resolve) => setTimeout(resolve, 120));
    const state = getSharedStoreState();

    // Sync waiter shift from Manager's active assignments
    const pratikProfile = state.waiters.find((w) => w.id === "wtr_pratik_01");
    const activeAssignments = state.assignments.filter(
      (a) => a.waiterId === "wtr_pratik_01" && a.status === "Active"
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
            timing: shiftDef?.displayTiming ?? `${primaryShift.startTime} – ${primaryShift.endTime}`,
            assignedTables: primaryShift.zone,
            status:
              pratikProfile?.availabilityStatus === "Available"
                ? ("On Duty" as const)
                : ("Break" as const),
          }
        : MOCK_WAITER_PROFILE.shift,
    };

    // Sync active orders & manager-applied discounts
    const syncedOrders: WaiterOrderRecord[] = state.orders.map((order) => {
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

    // Sync Active Events & their available event-specific menus
    const activeEvents: ActiveEventMenuHighlight[] = state.events
      .filter((ev) => resolveEffectiveEventStatus(ev) === "Active")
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
        branch: state.restaurant.branch,
        currencySymbol: state.restaurant.currencySymbol,
        floorZoneCount: 4,
      },
      waiter: syncedWaiter,
      notifications: MOCK_NOTIFICATIONS.map((item) => ({ ...item })),
      stats: {
        activeOrders: state.orders.filter((o) => o.status !== "Served").length,
        awaitingManagerConfirmation: state.orders.filter(
          (o) => o.status === "Pending"
        ).length,
        recentlySubmitted: state.orders.length + 10,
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
    await new Promise((resolve) => setTimeout(resolve, 100));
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
