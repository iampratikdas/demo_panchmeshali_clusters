import { apiClient } from "@/lib/api/api";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { appConfig } from "@/lib/config/env";
import {
  BRANCH_GEO_METADATA,
  INITIAL_CUSTOMER_ADDONS,
  INITIAL_CUSTOMER_COMBINATIONS,
  INITIAL_CUSTOMER_FREQUENT_PAIRS,
} from "@/lib/mock/customer-data";
import {
  getSharedStoreState,
  updateSharedStoreState,
} from "@/lib/mock/shared-store";
import { resolveEffectiveEventStatus } from "@/lib/services/manager-service";
import type {
  ComplaintCategory,
  CustomerAddonOption,
  CustomerCartItem,
  CustomerCartSummary,
  CustomerCategorySummary,
  CustomerComplaint,
  CustomerDashboardData,
  CustomerEventBundle,
  CustomerFoodItem,
  CustomerPaymentRecord,
  CustomerSelfProfile,
  CustomerVoucher,
  DiscoveryBranch,
  DiscoveryRestaurant,
  FoodReview,
  PaymentMethod,
  VoucherEvaluationResult,
} from "@/types/customer";
import type {
  FoodItem,
  ManagerOrder,
  RestaurantTable,
  SharedPocState,
} from "@/types/manager";
import type { TrendingPeriod } from "@/types/waiter";

export class CustomerDomainError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "CustomerDomainError";
    this.code = code;
  }
}

export interface AddToCartInput {
  branchId: string;
  foodItemId: string;
  eventId?: string;
  quantity: number;
  selectedCustomizations?: string[];
  selectedAddonIds?: string[];
  preparationNote?: string;
}

export interface PlaceCustomerOrderInput {
  branchId: string;
  tableId?: string; // Optional when dine-in; omitted for takeaway/counter pickup
  voucherCode?: string;
  guestNotes?: string;
}

export interface SubmitReviewInput {
  branchId: string;
  foodItemId: string;
  orderId: string;
  rating: number;
  comment: string;
  imageUrl?: string;
}

export interface SubmitComplaintInput {
  branchId: string;
  orderId: string;
  foodItemId?: string;
  category: ComplaintCategory;
  description: string;
  attachmentName?: string;
}

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function toDiscoveryBranch(
  state: SharedPocState,
  branchId: string,
  coords?: { latitude: number; longitude: number } | null
): DiscoveryBranch | null {
  const raw = state.branches.find((b) => b.id === branchId);
  if (!raw) return null;

  const rest = state.restaurants.find((r) => r.branchIds.includes(branchId));
  const geo = BRANCH_GEO_METADATA[branchId];
  const lat = geo?.latitude ?? 23.54;
  const lon = geo?.longitude ?? 87.3;

  return {
    ...raw,
    restaurantId: geo?.restaurantId ?? rest?.id ?? "rest_urban_kitchen",
    restaurantName: geo?.restaurantName ?? rest?.name ?? state.restaurant.name,
    latitude: lat,
    longitude: lon,
    openHours: geo?.openHours ?? "11:00 AM – 11:00 PM",
    isOpenNow: raw.status === "active" && (geo?.isOpenNow ?? true),
    distanceKm: coords
      ? haversineDistanceKm(coords.latitude, coords.longitude, lat, lon)
      : undefined,
  };
}

function resolveBranchMenu(
  state: SharedPocState,
  branchId: string
): CustomerFoodItem[] {
  const reviews = state.foodReviews;
  const items: CustomerFoodItem[] = [];

  for (const item of state.foodItems) {
    if (item.isArchived) continue;
    const override = state.branchFoodOverrides.find(
      (o) => o.branchId === branchId && o.foodItemId === item.id
    );
    const availability = override?.availability ?? item.availability;
    // Requirement: Never display unavailable food at the selected branch
    if (availability !== "available") continue;

    const pricePaise = override?.pricePaise ?? item.pricePaise;
    const itemReviews = reviews.filter((r) => r.foodItemId === item.id);
    const avgRating =
      itemReviews.length > 0
        ? Math.round(
            (itemReviews.reduce((sum, r) => sum + r.rating, 0) /
              itemReviews.length) *
              10
          ) / 10
        : Math.round((4.3 + (item.popularityScore % 7) * 0.1) * 10) / 10;

    items.push({
      id: item.id,
      name: item.name,
      description: item.description,
      category: item.category,
      pricePaise,
      image: item.image,
      dietary: item.dietary,
      ingredients: [...item.ingredients],
      prepTimeMinutes: item.prepTimeMinutes,
      spiceLevel: item.spiceLevel,
      customizationOptions: [...item.customizationOptions],
      availability,
      rating: avgRating,
      reviewCount: itemReviews.length + Math.round(item.popularityScore / 3),
      ordersToday: item.ordersToday,
      ordersWeek: item.ordersWeek,
      ordersMonth: item.ordersMonth,
    });
  }

  return items;
}

function buildBranchEvents(
  state: SharedPocState,
  branchId: string
): CustomerEventBundle[] {
  return state.events
    .filter((ev) => ev.branchId === branchId)
    .map((ev) => {
      const effectiveStatus = resolveEffectiveEventStatus(ev);
      return { ev, effectiveStatus };
    })
    .filter(({ effectiveStatus }) => effectiveStatus !== "Draft")
    .map(({ ev, effectiveStatus }) => ({
      event: {
        ...ev,
        effectiveStatus,
      },
      items: state.eventMenuItems
        .filter((mi) => mi.eventId === ev.id && mi.availability === "available")
        .map((mi) => ({
          id: mi.id,
          name: mi.name,
          description: mi.description,
          category: mi.category,
          pricePaise: mi.pricePaise,
          image: mi.image,
          dietary: mi.dietary,
          ingredients: [],
          prepTimeMinutes: 16,
          spiceLevel: "Medium" as const,
          customizationOptions: ["Mild Spice", "Chef Recommended"],
          availability: mi.availability,
          rating: 4.8,
          reviewCount: 24,
          ordersToday: 18,
          ordersWeek: 92,
          ordersMonth: 320,
          isEventItem: true,
          eventId: ev.id,
        })),
    }));
}

export interface CustomerService {
  discoverRestaurantsAndBranches(coords?: {
    latitude: number;
    longitude: number;
  } | null): Promise<{
    restaurants: DiscoveryRestaurant[];
    branches: DiscoveryBranch[];
  }>;

  getDashboardData(branchId: string): Promise<CustomerDashboardData>;
  getMenuItems(branchId: string): Promise<CustomerFoodItem[]>;
  getCategories(branchId: string): Promise<CustomerCategorySummary[]>;
  getFoodDetail(
    branchId: string,
    foodId: string
  ): Promise<{
    item: CustomerFoodItem;
    addons: CustomerAddonOption[];
    reviews: FoodReview[];
    combinations: typeof INITIAL_CUSTOMER_COMBINATIONS;
    canReviewOrderId: string | null;
  } | null>;

  getTrendingDishes(
    branchId: string,
    period: TrendingPeriod
  ): Promise<CustomerFoodItem[]>;

  getEvents(branchId: string): Promise<CustomerEventBundle[]>;
  getEventDetail(
    branchId: string,
    eventId: string
  ): Promise<CustomerEventBundle | null>;

  // Cart & Vouchers
  getCartSummary(
    branchId: string,
    voucherCode?: string
  ): Promise<CustomerCartSummary>;
  addToCart(input: AddToCartInput): Promise<CustomerCartSummary>;
  updateCartQuantity(
    branchId: string,
    cartItemId: string,
    quantity: number
  ): Promise<CustomerCartSummary>;
  removeCartItem(
    branchId: string,
    cartItemId: string
  ): Promise<CustomerCartSummary>;
  listVouchers(branchId: string): Promise<
    {
      voucher: CustomerVoucher;
      evaluation: VoucherEvaluationResult;
    }[]
  >;
  validateVoucher(
    branchId: string,
    code: string,
    itemsOverride?: CustomerCartItem[]
  ): Promise<VoucherEvaluationResult>;

  // Orders & Tables
  getAvailableTables(branchId: string): Promise<RestaurantTable[]>;
  placeOrder(input: PlaceCustomerOrderInput): Promise<ManagerOrder>;
  listOrders(branchId?: string): Promise<ManagerOrder[]>;
  getOrderById(orderId: string): Promise<ManagerOrder | null>;
  cancelOrder(orderId: string): Promise<ManagerOrder>;
  reorderToCart(branchId: string, orderId: string): Promise<{
    cart: CustomerCartSummary;
    skippedItems: string[];
  }>;

  // Payments
  getPaymentForOrder(orderId: string): Promise<CustomerPaymentRecord | null>;
  getPaymentById(paymentId: string): Promise<CustomerPaymentRecord | null>;
  listPayments(): Promise<CustomerPaymentRecord[]>;
  processMockPayment(
    orderId: string,
    method: PaymentMethod
  ): Promise<CustomerPaymentRecord>;

  // Reviews & Complaints
  listReviews(foodId?: string): Promise<FoodReview[]>;
  getQualifyingOrderIdsForFood(foodId: string): Promise<string[]>;
  submitReview(input: SubmitReviewInput): Promise<FoodReview>;
  updateReview(
    reviewId: string,
    rating: number,
    comment: string
  ): Promise<FoodReview>;
  listComplaints(): Promise<CustomerComplaint[]>;
  submitComplaint(input: SubmitComplaintInput): Promise<CustomerComplaint>;

  // Profile
  getProfile(): Promise<CustomerSelfProfile>;
  updateProfile(
    updates: Partial<
      Pick<
        CustomerSelfProfile,
        | "name"
        | "email"
        | "phone"
        | "dietaryPreference"
        | "spicePreference"
        | "favoriteCategories"
        | "favoriteFoodIds"
        | "voluntaryAllergies"
      >
    >
  ): Promise<CustomerSelfProfile>;
}

class MockCustomerService implements CustomerService {
  private evaluateVoucherInternal(
    state: SharedPocState,
    branchId: string,
    voucher: CustomerVoucher,
    items: CustomerCartItem[]
  ): VoucherEvaluationResult {
    const now = Date.now();
    const startMs = new Date(voucher.validFrom).getTime();
    const endMs = new Date(voucher.validUntil).getTime();

    if (now < startMs || now > endMs) {
      return {
        eligible: false,
        reason: "This voucher has expired or is not yet active.",
        discountAmountPaise: 0,
      };
    }

    if (voucher.usedCountByCustomer >= voucher.usageLimitPerCustomer) {
      return {
        eligible: false,
        reason: "You have reached the usage limit for this voucher.",
        discountAmountPaise: 0,
      };
    }

    if (
      voucher.applicableBranchIds.length > 0 &&
      !voucher.applicableBranchIds.includes(branchId)
    ) {
      return {
        eligible: false,
        reason: "Not valid at the currently selected branch.",
        discountAmountPaise: 0,
      };
    }

    const subtotal = items.reduce(
      (sum, item) =>
        sum +
        (item.unitPricePaise +
          item.selectedAddons.reduce((a, ad) => a + ad.pricePaise, 0)) *
          item.quantity,
      0
    );

    if (subtotal === 0) {
      return {
        eligible: false,
        reason: "Add items to your cart before applying a voucher.",
        discountAmountPaise: 0,
      };
    }

    if (subtotal < voucher.minOrderPaise) {
      return {
        eligible: false,
        reason: `Minimum order of ₹${Math.round(voucher.minOrderPaise / 100)} required.`,
        discountAmountPaise: 0,
      };
    }

    if (voucher.applicableCategories.length > 0) {
      const menuMap = new Map(
        state.foodItems.map((f) => [f.id, f.category])
      );
      const eventMap = new Map(
        state.eventMenuItems.map((e) => [e.id, e.category])
      );
      const hasMatchingCategory = items.some((it) => {
        const cat = menuMap.get(it.foodItemId) ?? eventMap.get(it.foodItemId);
        return cat ? voucher.applicableCategories.includes(cat) : false;
      });
      if (!hasMatchingCategory) {
        return {
          eligible: false,
          reason: `Requires an item from: ${voucher.applicableCategories.join(", ")}.`,
          discountAmountPaise: 0,
        };
      }
    }

    let rawDiscount =
      voucher.discountType === "percentage"
        ? Math.round((subtotal * voucher.discountValue) / 100)
        : voucher.discountValue;

    if (voucher.maxDiscountPaise !== undefined) {
      rawDiscount = Math.min(rawDiscount, voucher.maxDiscountPaise);
    }

    const capped = Math.min(subtotal, Math.max(0, rawDiscount));

    return {
      eligible: true,
      discountAmountPaise: capped,
    };
  }

  private computeCartSummary(
    state: SharedPocState,
    branchId: string,
    items: CustomerCartItem[],
    voucherCode?: string
  ): CustomerCartSummary {
    const subtotalPaise = items.reduce(
      (sum, item) =>
        sum +
        (item.unitPricePaise +
          item.selectedAddons.reduce((a, ad) => a + ad.pricePaise, 0)) *
          item.quantity,
      0
    );

    let appliedCode: string | undefined;
    let voucherDiscountPaise = 0;

    if (voucherCode) {
      const voucher = state.vouchers.find(
        (v) => v.code.toUpperCase() === voucherCode.trim().toUpperCase()
      );
      if (voucher) {
        const evalResult = this.evaluateVoucherInternal(
          state,
          branchId,
          voucher,
          items
        );
        if (evalResult.eligible) {
          appliedCode = voucher.code;
          voucherDiscountPaise = evalResult.discountAmountPaise;
        }
      }
    }

    const taxable = Math.max(0, subtotalPaise - voucherDiscountPaise);
    const taxRatePercent = state.restaurant.taxRatePercent;
    const taxPaise = Math.round((taxable * taxRatePercent) / 100);
    const finalPayablePaise = taxable + taxPaise;

    return {
      items,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotalPaise,
      voucherCode: appliedCode,
      voucherDiscountPaise,
      taxRatePercent,
      taxPaise,
      finalPayablePaise,
    };
  }

  async discoverRestaurantsAndBranches(
    coords?: { latitude: number; longitude: number } | null
  ): Promise<{
    restaurants: DiscoveryRestaurant[];
    branches: DiscoveryBranch[];
  }> {
    const state = getSharedStoreState();
    const branches = state.branches
      .map((b) => toDiscoveryBranch(state, b.id, coords))
      .filter((b): b is DiscoveryBranch => Boolean(b));

    if (coords) {
      branches.sort(
        (a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999)
      );
    }

    return {
      restaurants: state.restaurants,
      branches,
    };
  }

  async getDashboardData(branchId: string): Promise<CustomerDashboardData> {
    const state = getSharedStoreState();
    const branch =
      toDiscoveryBranch(state, branchId) ??
      (toDiscoveryBranch(state, state.branches[0].id) as DiscoveryBranch);
    const restaurant =
      state.restaurants.find((r) => r.id === branch.restaurantId) ??
      state.restaurants[0];

    const menu = resolveBranchMenu(state, branch.id);
    const categories = await this.getCategories(branch.id);
    const activeEvents = buildBranchEvents(state, branch.id).filter(
      (e) => e.event.effectiveStatus === "Active"
    );

    const profile = state.customerProfileData;
    const recommendedItems = [...menu]
      .filter((item) => {
        if (
          profile.dietaryPreference === "veg" &&
          item.dietary !== "veg"
        ) {
          return false;
        }
        if (
          profile.dietaryPreference === "non-veg" &&
          item.dietary !== "non-veg"
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aFav = profile.favoriteCategories.includes(a.category) ? 1 : 0;
        const bFav = profile.favoriteCategories.includes(b.category) ? 1 : 0;
        if (aFav !== bFav) return bFav - aFav;
        return b.rating - a.rating;
      })
      .slice(0, 4);

    const trendingToday = [...menu]
      .sort((a, b) => b.ordersToday - a.ordersToday)
      .slice(0, 4);

    const recentOrders = state.orders.filter(
      (o) =>
        o.customerId === profile.id &&
        o.branchId === branch.id
    );

    const availableTables = state.tables.filter(
      (t) =>
        t.branchId === branch.id &&
        !t.isArchived &&
        t.status === "available"
    );

    return {
      restaurant,
      branch,
      categories,
      recommendedItems,
      trendingToday,
      activeEvents,
      popularCombinations: INITIAL_CUSTOMER_COMBINATIONS,
      frequentlyOrderedTogether: INITIAL_CUSTOMER_FREQUENT_PAIRS,
      recommendedAddons: INITIAL_CUSTOMER_ADDONS,
      vouchers: state.vouchers.filter(
        (v) =>
          v.applicableBranchIds.length === 0 ||
          v.applicableBranchIds.includes(branch.id)
      ),
      recentOrders,
      availableTables,
    };
  }

  async getMenuItems(branchId: string): Promise<CustomerFoodItem[]> {
    const state = getSharedStoreState();
    return resolveBranchMenu(state, branchId);
  }

  async getCategories(branchId: string): Promise<CustomerCategorySummary[]> {
    const items = await this.getMenuItems(branchId);
    const map = new Map<
      FoodItem["category"],
      { count: number; cover: string }
    >();

    items.forEach((item) => {
      const existing = map.get(item.category);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(item.category, { count: 1, cover: item.image });
      }
    });

    return Array.from(map.entries()).map(([name, meta]) => ({
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      itemCount: meta.count,
      coverImage: meta.cover,
    }));
  }

  async getFoodDetail(
    branchId: string,
    foodId: string
  ): Promise<{
    item: CustomerFoodItem;
    addons: CustomerAddonOption[];
    reviews: FoodReview[];
    combinations: typeof INITIAL_CUSTOMER_COMBINATIONS;
    canReviewOrderId: string | null;
  } | null> {
    const state = getSharedStoreState();
    const menu = resolveBranchMenu(state, branchId);
    let item = menu.find((i) => i.id === foodId);

    if (!item) {
      const eventItems = buildBranchEvents(state, branchId).flatMap(
        (b) => b.items
      );
      item = eventItems.find((i) => i.id === foodId);
    }

    if (!item) return null;

    const addons = INITIAL_CUSTOMER_ADDONS.filter((ad) =>
      ad.applicableCategories.includes(item.category)
    );
    const reviews = state.foodReviews.filter((r) => r.foodItemId === foodId);
    const qualifyingOrders = await this.getQualifyingOrderIdsForFood(foodId);

    return {
      item,
      addons,
      reviews,
      combinations: INITIAL_CUSTOMER_COMBINATIONS,
      canReviewOrderId: qualifyingOrders[0] ?? null,
    };
  }

  async getTrendingDishes(
    branchId: string,
    period: TrendingPeriod
  ): Promise<CustomerFoodItem[]> {
    const menu = await this.getMenuItems(branchId);
    return [...menu].sort((a, b) => {
      if (period === "today") return b.ordersToday - a.ordersToday;
      if (period === "week") return b.ordersWeek - a.ordersWeek;
      return b.ordersMonth - a.ordersMonth;
    });
  }

  async getEvents(branchId: string): Promise<CustomerEventBundle[]> {
    const state = getSharedStoreState();
    return buildBranchEvents(state, branchId);
  }

  async getEventDetail(
    branchId: string,
    eventId: string
  ): Promise<CustomerEventBundle | null> {
    const bundles = await this.getEvents(branchId);
    return bundles.find((b) => b.event.id === eventId) ?? null;
  }

  async getCartSummary(
    branchId: string,
    voucherCode?: string
  ): Promise<CustomerCartSummary> {
    const state = getSharedStoreState();
    const items = state.customerCarts[branchId] ?? [];
    return this.computeCartSummary(state, branchId, items, voucherCode);
  }

  async addToCart(input: AddToCartInput): Promise<CustomerCartSummary> {
    const state = getSharedStoreState();
    let resolvedItem: CustomerFoodItem | undefined;

    if (input.eventId) {
      const events = buildBranchEvents(state, input.branchId);
      const bundle = events.find((e) => e.event.id === input.eventId);
      if (!bundle || bundle.event.effectiveStatus !== "Active") {
        throw new CustomerDomainError(
          "EVENT_INACTIVE",
          "Items from non-active events cannot be ordered."
        );
      }
      resolvedItem = bundle.items.find((i) => i.id === input.foodItemId);
    } else {
      const menu = resolveBranchMenu(state, input.branchId);
      resolvedItem = menu.find((i) => i.id === input.foodItemId);
    }

    if (!resolvedItem) {
      throw new CustomerDomainError(
        "UNAVAILABLE",
        "This item is currently unavailable at the selected branch."
      );
    }

    const allowedCustomizations = new Set(resolvedItem.customizationOptions);
    const filteredCustomizations = (input.selectedCustomizations ?? []).filter(
      (c) => allowedCustomizations.has(c)
    );

    const selectedAddons = INITIAL_CUSTOMER_ADDONS.filter((ad) =>
      (input.selectedAddonIds ?? []).includes(ad.id)
    );

    const qty = Math.max(1, Math.round(input.quantity));
    const cartItem: CustomerCartItem = {
      id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      branchId: input.branchId,
      foodItemId: resolvedItem.id,
      eventId: input.eventId,
      name: resolvedItem.name,
      image: resolvedItem.image,
      dietary: resolvedItem.dietary,
      unitPricePaise: resolvedItem.pricePaise,
      quantity: qty,
      selectedCustomizations: filteredCustomizations,
      selectedAddons,
      preparationNote: input.preparationNote?.trim() || undefined,
    };

    const nextState = updateSharedStoreState((s) => {
      const existing = s.customerCarts[input.branchId] ?? [];
      return {
        ...s,
        customerCarts: {
          ...s.customerCarts,
          [input.branchId]: [...existing, cartItem],
        },
      };
    });

    return this.computeCartSummary(
      nextState,
      input.branchId,
      nextState.customerCarts[input.branchId] ?? []
    );
  }

  async updateCartQuantity(
    branchId: string,
    cartItemId: string,
    quantity: number
  ): Promise<CustomerCartSummary> {
    const nextState = updateSharedStoreState((s) => {
      const existing = s.customerCarts[branchId] ?? [];
      const updated =
        quantity <= 0
          ? existing.filter((i) => i.id !== cartItemId)
          : existing.map((i) =>
              i.id === cartItemId ? { ...i, quantity: Math.round(quantity) } : i
            );
      return {
        ...s,
        customerCarts: {
          ...s.customerCarts,
          [branchId]: updated,
        },
      };
    });

    return this.computeCartSummary(
      nextState,
      branchId,
      nextState.customerCarts[branchId] ?? []
    );
  }

  async removeCartItem(
    branchId: string,
    cartItemId: string
  ): Promise<CustomerCartSummary> {
    return this.updateCartQuantity(branchId, cartItemId, 0);
  }

  async listVouchers(branchId: string): Promise<
    {
      voucher: CustomerVoucher;
      evaluation: VoucherEvaluationResult;
    }[]
  > {
    const state = getSharedStoreState();
    const items = state.customerCarts[branchId] ?? [];
    return state.vouchers.map((voucher) => ({
      voucher,
      evaluation: this.evaluateVoucherInternal(state, branchId, voucher, items),
    }));
  }

  async validateVoucher(
    branchId: string,
    code: string,
    itemsOverride?: CustomerCartItem[]
  ): Promise<VoucherEvaluationResult> {
    const state = getSharedStoreState();
    const voucher = state.vouchers.find(
      (v) => v.code.toUpperCase() === code.trim().toUpperCase()
    );
    if (!voucher) {
      return {
        eligible: false,
        reason: "Voucher code not recognized.",
        discountAmountPaise: 0,
      };
    }

    const items = itemsOverride ?? state.customerCarts[branchId] ?? [];
    return this.evaluateVoucherInternal(state, branchId, voucher, items);
  }

  async getAvailableTables(branchId: string): Promise<RestaurantTable[]> {
    const state = getSharedStoreState();
    return state.tables.filter(
      (t) =>
        t.branchId === branchId &&
        !t.isArchived &&
        t.status === "available"
    );
  }

  async placeOrder(input: PlaceCustomerOrderInput): Promise<ManagerOrder> {
    const state = getSharedStoreState();
    const branch = state.branches.find((b) => b.id === input.branchId);
    if (!branch || branch.status !== "active") {
      throw new CustomerDomainError(
        "BRANCH_CLOSED",
        "The selected branch is not currently accepting orders."
      );
    }

    const cartItems = state.customerCarts[input.branchId] ?? [];
    if (cartItems.length === 0) {
      throw new CustomerDomainError("EMPTY_CART", "Your cart is empty.");
    }

    // Re-validate availability & live branch pricing for every cart item
    const menu = resolveBranchMenu(state, input.branchId);
    const activeEvents = buildBranchEvents(state, input.branchId).filter(
      (e) => e.event.effectiveStatus === "Active"
    );

    const validatedOrderItems = cartItems.map((ci) => {
      const liveDish = ci.eventId
        ? activeEvents
            .find((e) => e.event.id === ci.eventId)
            ?.items.find((i) => i.id === ci.foodItemId)
        : menu.find((i) => i.id === ci.foodItemId);

      if (!liveDish) {
        throw new CustomerDomainError(
          "ITEM_UNAVAILABLE",
          `"${ci.name}" is no longer available at ${branch.name}. Remove it to continue.`
        );
      }

      const addonSum = ci.selectedAddons.reduce(
        (sum, ad) => sum + ad.pricePaise,
        0
      );
      const customLabels = [
        ...ci.selectedCustomizations,
        ...ci.selectedAddons.map((a) => `+ ${a.name}`),
        ...(ci.preparationNote ? [`Note: ${ci.preparationNote}`] : []),
      ];

      return {
        id: `oi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        foodItemId: liveDish.id,
        name: liveDish.name,
        quantity: ci.quantity,
        unitPricePaise: liveDish.pricePaise + addonSum,
        customizations: customLabels,
        dietary: liveDish.dietary,
      };
    });

    // Validate table if dine-in selected
    let tableId = "takeaway";
    let tableNumber = "Takeaway";
    if (input.tableId && input.tableId !== "takeaway") {
      const table = state.tables.find(
        (t) =>
          t.id === input.tableId &&
          t.branchId === input.branchId &&
          !t.isArchived
      );
      if (!table || table.status !== "available") {
        throw new CustomerDomainError(
          "TABLE_UNAVAILABLE",
          "The selected table is no longer available. Please choose another table."
        );
      }
      tableId = table.id;
      tableNumber = table.tableNumber;
    }

    const summary = this.computeCartSummary(
      state,
      input.branchId,
      cartItems,
      input.voucherCode
    );

    if (input.voucherCode && !summary.voucherCode) {
      const check = await this.validateVoucher(
        input.branchId,
        input.voucherCode,
        cartItems
      );
      throw new CustomerDomainError(
        "INVALID_VOUCHER",
        check.reason ?? "Applied voucher is no longer eligible."
      );
    }

    const branchWaiter = state.waiters.find(
      (w) =>
        w.branchId === input.branchId && w.availabilityStatus === "Available"
    );

    const orderId = `ORD-${Math.floor(5200 + (Date.now() % 4500))}`;
    const newOrder: ManagerOrder = {
      id: orderId,
      branchId: input.branchId,
      tableId,
      customerId: state.customerProfileData.id,
      customerName: state.customerProfileData.name,
      tableNumber,
      waiterId: branchWaiter?.id ?? "wtr_pratik_01",
      waiterName: branchWaiter?.name ?? "Pratik Das",
      items: validatedOrderItems,
      subtotalPaise: summary.subtotalPaise,
      discountAmountPaise: summary.voucherDiscountPaise,
      voucherCode: summary.voucherCode,
      voucherDiscountPaise: summary.voucherDiscountPaise,
      taxPaise: summary.taxPaise,
      totalPaise: summary.finalPayablePaise,
      status: "Pending",
      paymentStatus: "Pending",
      orderSource: "customer",
      diningSessionActive: tableId !== "takeaway",
      createdAt: new Date().toISOString(),
      guestNotes: input.guestNotes?.trim() || undefined,
      discounts: [],
    };

    updateSharedStoreState((s) => ({
      ...s,
      orders: [newOrder, ...s.orders],
      tables:
        tableId !== "takeaway"
          ? s.tables.map((t) =>
              t.id === tableId
                ? { ...t, status: "occupied", activeOrderId: orderId }
                : t
            )
          : s.tables,
      vouchers: summary.voucherCode
        ? s.vouchers.map((v) =>
            v.code === summary.voucherCode
              ? { ...v, usedCountByCustomer: v.usedCountByCustomer + 1 }
              : v
          )
        : s.vouchers,
      customerCarts: {
        ...s.customerCarts,
        [input.branchId]: [],
      },
      notifications: [
        {
          id: `mnot_${Date.now()}`,
          branchId: input.branchId,
          title: `New Customer Order #${orderId}`,
          message: `${newOrder.customerName} (${tableNumber}) placed an order for ₹${Math.round(newOrder.totalPaise / 100)}.`,
          timeAgo: "Just now",
          unread: true,
          category: "order",
        },
        ...s.notifications,
      ],
      activities: [
        {
          id: `act_${Date.now()}`,
          branchId: input.branchId,
          action: "Customer Self-Order",
          detail: `${newOrder.customerName} placed #${orderId} (${tableNumber}).`,
          timestamp: new Date().toISOString(),
          category: "table",
        },
        ...s.activities,
      ],
    }));

    return newOrder;
  }

  async listOrders(branchId?: string): Promise<ManagerOrder[]> {
    const state = getSharedStoreState();
    const customerId = state.customerProfileData.id;
    return state.orders.filter(
      (o) =>
        o.customerId === customerId &&
        (!branchId || o.branchId === branchId)
    );
  }

  async getOrderById(orderId: string): Promise<ManagerOrder | null> {
    const state = getSharedStoreState();
    return (
      state.orders.find(
        (o) =>
          o.id === orderId &&
          o.customerId === state.customerProfileData.id
      ) ?? null
    );
  }

  async cancelOrder(orderId: string): Promise<ManagerOrder> {
    const state = getSharedStoreState();
    const target = state.orders.find(
      (o) =>
        o.id === orderId && o.customerId === state.customerProfileData.id
    );
    if (!target) {
      throw new CustomerDomainError("NOT_FOUND", "Order not found.");
    }
    if (target.status !== "Pending") {
      throw new CustomerDomainError(
        "CANNOT_CANCEL",
        "Only Pending orders can be cancelled before kitchen preparation begins."
      );
    }

    const cancelled: ManagerOrder = {
      ...target,
      status: "Cancelled",
      diningSessionActive: false,
    };

    updateSharedStoreState((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === orderId ? cancelled : o)),
      tables:
        target.tableId !== "takeaway"
          ? s.tables.map((t) =>
              t.id === target.tableId
                ? { ...t, status: "available", activeOrderId: undefined }
                : t
            )
          : s.tables,
    }));

    return cancelled;
  }

  async reorderToCart(
    branchId: string,
    orderId: string
  ): Promise<{ cart: CustomerCartSummary; skippedItems: string[] }> {
    const state = getSharedStoreState();
    const order = state.orders.find(
      (o) =>
        o.id === orderId && o.customerId === state.customerProfileData.id
    );
    if (!order) {
      throw new CustomerDomainError("NOT_FOUND", "Order not found.");
    }

    const availableMenu = resolveBranchMenu(state, branchId);
    const skippedItems: string[] = [];

    for (const item of order.items) {
      const liveDish = availableMenu.find((m) => m.id === item.foodItemId);
      if (!liveDish) {
        skippedItems.push(item.name);
        continue;
      }
      await this.addToCart({
        branchId,
        foodItemId: liveDish.id,
        quantity: item.quantity,
      });
    }

    const cart = await this.getCartSummary(branchId);
    return { cart, skippedItems };
  }

  async getPaymentForOrder(
    orderId: string
  ): Promise<CustomerPaymentRecord | null> {
    const state = getSharedStoreState();
    return state.customerPayments.find((p) => p.orderId === orderId) ?? null;
  }

  async getPaymentById(
    paymentId: string
  ): Promise<CustomerPaymentRecord | null> {
    const state = getSharedStoreState();
    return state.customerPayments.find((p) => p.id === paymentId) ?? null;
  }

  async listPayments(): Promise<CustomerPaymentRecord[]> {
    const state = getSharedStoreState();
    return state.customerPayments;
  }

  async processMockPayment(
    orderId: string,
    method: PaymentMethod
  ): Promise<CustomerPaymentRecord> {
    await new Promise((resolve) => setTimeout(resolve, 650));

    const state = getSharedStoreState();
    const order = state.orders.find(
      (o) =>
        o.id === orderId && o.customerId === state.customerProfileData.id
    );
    if (!order) {
      throw new CustomerDomainError("NOT_FOUND", "Order not found.");
    }
    if (order.paymentStatus === "Successful") {
      const existing = state.customerPayments.find(
        (p) => p.orderId === orderId
      );
      if (existing) return existing;
    }

    const branch = toDiscoveryBranch(state, order.branchId);
    const paymentId = `pay_${Date.now()}`;
    const now = new Date().toISOString();

    const record: CustomerPaymentRecord = {
      id: paymentId,
      orderId: order.id,
      branchId: order.branchId,
      branchName: branch?.name ?? "Branch",
      restaurantName: branch?.restaurantName ?? state.restaurant.name,
      amountPaise: order.totalPaise,
      method,
      status: "Successful",
      transactionRef: `SW-MOCK-${method.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      paidAt: now,
      createdAt: now,
    };

    updateSharedStoreState((s) => ({
      ...s,
      customerPayments: [record, ...s.customerPayments],
      orders: s.orders.map((o) =>
        o.id === orderId
          ? { ...o, paymentStatus: "Successful", paymentId }
          : o
      ),
    }));

    return record;
  }

  async listReviews(foodId?: string): Promise<FoodReview[]> {
    const state = getSharedStoreState();
    return foodId
      ? state.foodReviews.filter((r) => r.foodItemId === foodId)
      : state.foodReviews;
  }

  async getQualifyingOrderIdsForFood(foodId: string): Promise<string[]> {
    const state = getSharedStoreState();
    const customerId = state.customerProfileData.id;
    return state.orders
      .filter(
        (o) =>
          o.customerId === customerId &&
          (o.status === "Served" || o.status === "Completed") &&
          o.items.some((i) => i.foodItemId === foodId)
      )
      .map((o) => o.id);
  }

  async submitReview(input: SubmitReviewInput): Promise<FoodReview> {
    const state = getSharedStoreState();
    const qualifying = await this.getQualifyingOrderIdsForFood(input.foodItemId);
    if (!qualifying.includes(input.orderId)) {
      throw new CustomerDomainError(
        "NOT_VERIFIED_PURCHASE",
        "You can only submit a verified review for dishes from a completed or served order."
      );
    }

    if (!input.comment.trim()) {
      throw new CustomerDomainError(
        "VALIDATION",
        "Please write a short review comment."
      );
    }

    const dish = state.foodItems.find((f) => f.id === input.foodItemId);
    const created: FoodReview = {
      id: `rev_${Date.now()}`,
      foodItemId: input.foodItemId,
      foodName: dish?.name ?? "Ordered Dish",
      orderId: input.orderId,
      branchId: input.branchId,
      customerId: state.customerProfileData.id,
      customerDisplayName: state.customerProfileData.name,
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      comment: input.comment.trim(),
      imageUrl: input.imageUrl,
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      foodReviews: [created, ...s.foodReviews],
    }));

    return created;
  }

  async updateReview(
    reviewId: string,
    rating: number,
    comment: string
  ): Promise<FoodReview> {
    const state = getSharedStoreState();
    const existing = state.foodReviews.find(
      (r) =>
        r.id === reviewId && r.customerId === state.customerProfileData.id
    );
    if (!existing) {
      throw new CustomerDomainError("NOT_FOUND", "Review not found.");
    }
    const updated: FoodReview = {
      ...existing,
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim(),
      updatedAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      foodReviews: s.foodReviews.map((r) => (r.id === reviewId ? updated : r)),
    }));

    return updated;
  }

  async listComplaints(): Promise<CustomerComplaint[]> {
    const state = getSharedStoreState();
    return state.customerComplaints.filter(
      (c) => c.customerId === state.customerProfileData.id
    );
  }

  async submitComplaint(
    input: SubmitComplaintInput
  ): Promise<CustomerComplaint> {
    const state = getSharedStoreState();
    if (!input.orderId || !input.description.trim()) {
      throw new CustomerDomainError(
        "VALIDATION",
        "Related order and complaint description are required."
      );
    }

    const dish = input.foodItemId
      ? state.foodItems.find((f) => f.id === input.foodItemId)
      : undefined;

    const created: CustomerComplaint = {
      id: `cmp_${Date.now()}`,
      customerId: state.customerProfileData.id,
      branchId: input.branchId,
      orderId: input.orderId,
      foodItemId: input.foodItemId || undefined,
      foodName: dish?.name,
      category: input.category,
      description: input.description.trim(),
      attachmentName: input.attachmentName,
      status: "Submitted",
      createdAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      customerComplaints: [created, ...s.customerComplaints],
      notifications: [
        {
          id: `mnot_cmp_${Date.now()}`,
          branchId: input.branchId,
          title: `Customer Complaint (${input.category})`,
          message: `${s.customerProfileData.name} submitted feedback on #${input.orderId}.`,
          timeAgo: "Just now",
          unread: true,
          category: "system",
        },
        ...s.notifications,
      ],
    }));

    return created;
  }

  async getProfile(): Promise<CustomerSelfProfile> {
    return getSharedStoreState().customerProfileData;
  }

  async updateProfile(
    updates: Partial<
      Pick<
        CustomerSelfProfile,
        | "name"
        | "email"
        | "phone"
        | "dietaryPreference"
        | "spicePreference"
        | "favoriteCategories"
        | "favoriteFoodIds"
        | "voluntaryAllergies"
      >
    >
  ): Promise<CustomerSelfProfile> {
    let updated: CustomerSelfProfile | null = null;
    updateSharedStoreState((s) => {
      updated = {
        ...s.customerProfileData,
        ...updates,
      };
      return {
        ...s,
        customerProfileData: updated,
      };
    });
    return updated as unknown as CustomerSelfProfile;
  }
}

/**
 * Future Go backend CustomerService using centralized apiClient.
 */
class ApiCustomerService implements CustomerService {
  async discoverRestaurantsAndBranches(coords?: {
    latitude: number;
    longitude: number;
  } | null): Promise<{
    restaurants: DiscoveryRestaurant[];
    branches: DiscoveryBranch[];
  }> {
    const [restRes, branchRes] = await Promise.all([
      apiClient.get<DiscoveryRestaurant[]>(
        coords
          ? API_ENDPOINTS.restaurants.nearby(coords.latitude, coords.longitude)
          : API_ENDPOINTS.restaurants.list
      ),
      apiClient.get<DiscoveryBranch[]>(
        API_ENDPOINTS.restaurants.branches("default")
      ),
    ]);
    return { restaurants: restRes.data, branches: branchRes.data };
  }

  async getDashboardData(branchId: string): Promise<CustomerDashboardData> {
    const res = await apiClient.get<CustomerDashboardData>(
      API_ENDPOINTS.customer.menu.recommendations(branchId)
    );
    return res.data;
  }

  async getMenuItems(branchId: string): Promise<CustomerFoodItem[]> {
    const res = await apiClient.get<CustomerFoodItem[]>(
      API_ENDPOINTS.customer.menu.list(branchId)
    );
    return res.data;
  }

  async getCategories(branchId: string): Promise<CustomerCategorySummary[]> {
    const res = await apiClient.get<CustomerCategorySummary[]>(
      API_ENDPOINTS.customer.menu.categories(branchId)
    );
    return res.data;
  }

  async getFoodDetail(
    branchId: string,
    foodId: string
  ): Promise<{
    item: CustomerFoodItem;
    addons: CustomerAddonOption[];
    reviews: FoodReview[];
    combinations: typeof INITIAL_CUSTOMER_COMBINATIONS;
    canReviewOrderId: string | null;
  } | null> {
    const res = await apiClient.get<{
      item: CustomerFoodItem;
      addons: CustomerAddonOption[];
      reviews: FoodReview[];
      combinations: typeof INITIAL_CUSTOMER_COMBINATIONS;
      canReviewOrderId: string | null;
    }>(API_ENDPOINTS.customer.menu.detail(foodId, branchId));
    return res.data;
  }

  async getTrendingDishes(
    branchId: string,
    period: TrendingPeriod
  ): Promise<CustomerFoodItem[]> {
    const res = await apiClient.get<CustomerFoodItem[]>(
      API_ENDPOINTS.customer.menu.trending(branchId, period)
    );
    return res.data;
  }

  async getEvents(branchId: string): Promise<CustomerEventBundle[]> {
    const res = await apiClient.get<CustomerEventBundle[]>(
      API_ENDPOINTS.customer.events.list(branchId)
    );
    return res.data;
  }

  async getEventDetail(
    _branchId: string,
    eventId: string
  ): Promise<CustomerEventBundle | null> {
    const res = await apiClient.get<CustomerEventBundle>(
      API_ENDPOINTS.customer.events.detail(eventId)
    );
    return res.data;
  }

  async getCartSummary(branchId: string): Promise<CustomerCartSummary> {
    const res = await apiClient.get<CustomerCartSummary>(
      API_ENDPOINTS.customer.cart.get(branchId)
    );
    return res.data;
  }

  async addToCart(input: AddToCartInput): Promise<CustomerCartSummary> {
    const res = await apiClient.post<CustomerCartSummary>(
      API_ENDPOINTS.customer.cart.addItem,
      input
    );
    return res.data;
  }

  async updateCartQuantity(
    _branchId: string,
    cartItemId: string,
    quantity: number
  ): Promise<CustomerCartSummary> {
    const res = await apiClient.put<CustomerCartSummary>(
      API_ENDPOINTS.customer.cart.updateItem(cartItemId),
      { quantity }
    );
    return res.data;
  }

  async removeCartItem(
    _branchId: string,
    cartItemId: string
  ): Promise<CustomerCartSummary> {
    const res = await apiClient.delete<CustomerCartSummary>(
      API_ENDPOINTS.customer.cart.removeItem(cartItemId)
    );
    return res.data;
  }

  async listVouchers(branchId: string): Promise<
    { voucher: CustomerVoucher; evaluation: VoucherEvaluationResult }[]
  > {
    const res = await apiClient.get<
      { voucher: CustomerVoucher; evaluation: VoucherEvaluationResult }[]
    >(API_ENDPOINTS.customer.vouchers.list(branchId));
    return res.data;
  }

  async validateVoucher(
    branchId: string,
    code: string
  ): Promise<VoucherEvaluationResult> {
    const res = await apiClient.post<VoucherEvaluationResult>(
      API_ENDPOINTS.customer.vouchers.validate,
      { branchId, code }
    );
    return res.data;
  }

  async getAvailableTables(branchId: string): Promise<RestaurantTable[]> {
    const res = await apiClient.get<RestaurantTable[]>(
      API_ENDPOINTS.manager.tables.list(branchId)
    );
    return res.data;
  }

  async placeOrder(input: PlaceCustomerOrderInput): Promise<ManagerOrder> {
    const res = await apiClient.post<ManagerOrder>(
      API_ENDPOINTS.customer.orders.create,
      input
    );
    return res.data;
  }

  async listOrders(): Promise<ManagerOrder[]> {
    const res = await apiClient.get<ManagerOrder[]>(
      API_ENDPOINTS.customer.orders.list
    );
    return res.data;
  }

  async getOrderById(orderId: string): Promise<ManagerOrder | null> {
    const res = await apiClient.get<ManagerOrder>(
      API_ENDPOINTS.customer.orders.detail(orderId)
    );
    return res.data;
  }

  async cancelOrder(orderId: string): Promise<ManagerOrder> {
    const res = await apiClient.post<ManagerOrder>(
      API_ENDPOINTS.customer.orders.cancel(orderId)
    );
    return res.data;
  }

  async reorderToCart(
    _branchId: string,
    orderId: string
  ): Promise<{ cart: CustomerCartSummary; skippedItems: string[] }> {
    const res = await apiClient.post<{
      cart: CustomerCartSummary;
      skippedItems: string[];
    }>(API_ENDPOINTS.customer.orders.reorder(orderId));
    return res.data;
  }

  async getPaymentForOrder(
    orderId: string
  ): Promise<CustomerPaymentRecord | null> {
    const res = await apiClient.get<CustomerPaymentRecord>(
      API_ENDPOINTS.customer.payments.forOrder(orderId)
    );
    return res.data;
  }

  async getPaymentById(
    paymentId: string
  ): Promise<CustomerPaymentRecord | null> {
    const res = await apiClient.get<CustomerPaymentRecord>(
      API_ENDPOINTS.customer.payments.detail(paymentId)
    );
    return res.data;
  }

  async listPayments(): Promise<CustomerPaymentRecord[]> {
    return [];
  }

  async processMockPayment(
    orderId: string,
    method: PaymentMethod
  ): Promise<CustomerPaymentRecord> {
    const intent = await apiClient.post<CustomerPaymentRecord>(
      API_ENDPOINTS.customer.payments.createIntent(orderId),
      { method }
    );
    const confirmed = await apiClient.post<CustomerPaymentRecord>(
      API_ENDPOINTS.customer.payments.confirm(intent.data.id)
    );
    return confirmed.data;
  }

  async listReviews(foodId?: string): Promise<FoodReview[]> {
    const res = await apiClient.get<FoodReview[]>(
      API_ENDPOINTS.customer.reviews.list(foodId)
    );
    return res.data;
  }

  async getQualifyingOrderIdsForFood(): Promise<string[]> {
    return [];
  }

  async submitReview(input: SubmitReviewInput): Promise<FoodReview> {
    const res = await apiClient.post<FoodReview>(
      API_ENDPOINTS.customer.reviews.create,
      input
    );
    return res.data;
  }

  async updateReview(
    reviewId: string,
    rating: number,
    comment: string
  ): Promise<FoodReview> {
    const res = await apiClient.put<FoodReview>(
      API_ENDPOINTS.customer.reviews.update(reviewId),
      { rating, comment }
    );
    return res.data;
  }

  async listComplaints(): Promise<CustomerComplaint[]> {
    const res = await apiClient.get<CustomerComplaint[]>(
      API_ENDPOINTS.customer.complaints.list
    );
    return res.data;
  }

  async submitComplaint(
    input: SubmitComplaintInput
  ): Promise<CustomerComplaint> {
    const res = await apiClient.post<CustomerComplaint>(
      API_ENDPOINTS.customer.complaints.create,
      input
    );
    return res.data;
  }

  async getProfile(): Promise<CustomerSelfProfile> {
    const res = await apiClient.get<CustomerSelfProfile>(
      API_ENDPOINTS.customer.profile.get
    );
    return res.data;
  }

  async updateProfile(
    updates: Partial<CustomerSelfProfile>
  ): Promise<CustomerSelfProfile> {
    const res = await apiClient.put<CustomerSelfProfile>(
      API_ENDPOINTS.customer.profile.update,
      updates
    );
    return res.data;
  }
}

let cachedCustomerService: CustomerService | null = null;

export function getCustomerService(): CustomerService {
  if (!cachedCustomerService) {
    cachedCustomerService =
      appConfig.authMode === "api"
        ? new ApiCustomerService()
        : new MockCustomerService();
  }
  return cachedCustomerService;
}
