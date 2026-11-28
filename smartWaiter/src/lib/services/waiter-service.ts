import { apiClient } from "@/lib/api/api";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { appConfig } from "@/lib/config/env";
import {
  MOCK_CUSTOMER_PREFERENCES,
  MOCK_FREQUENTLY_TOGETHER,
  MOCK_NOTIFICATIONS,
  MOCK_ORDER_SUMMARY_STATS,
  MOCK_POPULAR_COMBINATIONS,
  MOCK_RECENT_ORDERS,
  MOCK_RECOMMENDED_ADDONS,
  MOCK_RESTAURANT_INFO,
  MOCK_TRENDING_DISHES,
  MOCK_WAITER_PROFILE,
} from "@/lib/mock/waiter-data";
import type {
  CustomerPreferenceId,
  PreferenceRecommendationItem,
  TrendingDish,
  TrendingPeriod,
  WaiterDashboardSnapshot,
} from "@/types/waiter";

export interface WaiterDataService {
  getDashboardSnapshot(): Promise<WaiterDashboardSnapshot>;
  getTrendingDishes(period: TrendingPeriod): Promise<TrendingDish[]>;
  getPreferenceRecommendations(
    selectedPreferences: CustomerPreferenceId[]
  ): Promise<PreferenceRecommendationItem[]>;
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
 * Frontend-only mock waiter service.
 * Keeps all sorting, filtering, and demo recommendation logic outside UI components.
 */
class MockWaiterService implements WaiterDataService {
  async getDashboardSnapshot(): Promise<WaiterDashboardSnapshot> {
    await new Promise((resolve) => setTimeout(resolve, 180));
    return {
      restaurant: MOCK_RESTAURANT_INFO,
      waiter: MOCK_WAITER_PROFILE,
      notifications: MOCK_NOTIFICATIONS.map((item) => ({ ...item })),
      stats: { ...MOCK_ORDER_SUMMARY_STATS },
      recentOrders: MOCK_RECENT_ORDERS.map((order) => ({ ...order })),
      popularCombinations: MOCK_POPULAR_COMBINATIONS.map((c) => ({ ...c })),
      frequentlyOrderedTogether: MOCK_FREQUENTLY_TOGETHER.map((f) => ({
        ...f,
      })),
      recommendedAddons: MOCK_RECOMMENDED_ADDONS.map((a) => ({ ...a })),
      preferenceOptions: MOCK_CUSTOMER_PREFERENCES.map((p) => ({ ...p })),
    };
  }

  async getTrendingDishes(period: TrendingPeriod): Promise<TrendingDish[]> {
    await new Promise((resolve) => setTimeout(resolve, 140));
    return [...MOCK_TRENDING_DISHES].sort(
      (a, b) => b.ordersByPeriod[period] - a.ordersByPeriod[period]
    );
  }

  async getPreferenceRecommendations(
    selectedPreferences: CustomerPreferenceId[]
  ): Promise<PreferenceRecommendationItem[]> {
    if (selectedPreferences.length === 0) {
      return [];
    }

    const scored = MOCK_TRENDING_DISHES.map((dish) => {
      const matched = selectedPreferences.filter((pref) =>
        matchesPreference(dish, pref)
      );
      return {
        dish,
        matched,
      };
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
