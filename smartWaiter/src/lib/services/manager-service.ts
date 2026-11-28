import { apiClient } from "@/lib/api/api";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { appConfig } from "@/lib/config/env";
import { SHIFT_DEFINITIONS } from "@/lib/mock/manager-data";
import {
  getSharedStoreState,
  resetSharedStoreState,
  updateSharedStoreState,
} from "@/lib/mock/shared-store";
import type {
  AssignmentConflict,
  AssignmentScheduleType,
  CustomerProfile,
  DietaryPreference,
  DiscountType,
  EventMenuItem,
  EventStatus,
  EventType,
  FoodAvailability,
  FoodCategory,
  FoodItem,
  ManagerActivity,
  ManagerDashboardSnapshot,
  ManagerOrder,
  ManagerOrderStatus,
  OrderDiscount,
  RestaurantEvent,
  ShiftType,
  SpiceLevel,
  WaiterAssignment,
  WaiterStaffProfile,
  WhatsAppAudience,
  WhatsAppAudienceSegment,
  WhatsAppCampaign,
  WhatsAppCampaignType,
} from "@/types/manager";

export interface UpsertFoodInput {
  name: string;
  description: string;
  category: FoodCategory;
  pricePaise: number;
  image?: string;
  dietary: DietaryPreference;
  ingredients: string[];
  prepTimeMinutes: number;
  spiceLevel: SpiceLevel;
  customizationOptions: string[];
  availability: FoodAvailability;
}

export interface UpsertEventInput {
  name: string;
  description: string;
  bannerImage?: string;
  eventType: EventType;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  branch: string;
  status: EventStatus;
  expectedPopularity: number;
}

export interface AddEventMenuItemInput {
  sourceFoodItemId?: string;
  name: string;
  description: string;
  category: FoodCategory;
  pricePaise: number;
  dietary: DietaryPreference;
  image?: string;
  availability: FoodAvailability;
}

export interface CreateAssignmentInput {
  waiterId: string;
  scheduleType: AssignmentScheduleType;
  shiftType: ShiftType;
  zone: string;
  notes?: string;
  date?: string; // daily
  startDate?: string; // weekly
  endDate?: string; // weekly
  weekdays?: number[]; // weekly (0=Sun..6=Sat)
  month?: string; // monthly YYYY-MM
  monthDays?: number[]; // monthly 1..31
}

export interface ApplyDiscountInput {
  orderId: string;
  type: DiscountType;
  value: number;
  reason: string;
  managerNote?: string;
}

export interface SaveWhatsAppCampaignInput {
  id?: string;
  name: string;
  campaignType: WhatsAppCampaignType;
  audienceSegment: WhatsAppAudienceSegment;
  messageContent: string;
  linkedEventId?: string;
  promotionalOffer?: string;
  scheduledFor?: string;
}

export class ManagerDomainError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ManagerDomainError";
    this.code = code;
  }
}

export const SUPPORTED_WHATSAPP_PLACEHOLDERS = [
  "customer_name",
  "restaurant_name",
  "event_name",
  "discount",
  "event_date",
] as const;

export function resolveEffectiveEventStatus(
  event: RestaurantEvent,
  now = new Date()
): EventStatus {
  if (
    event.status === "Draft" ||
    event.status === "Completed" ||
    event.status === "Cancelled"
  ) {
    return event.status;
  }

  const startDt = new Date(`${event.startDate}T${event.startTime || "00:00"}:00+05:30`);
  const endDt = new Date(`${event.endDate}T${event.endTime || "23:59"}:00+05:30`);

  if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime())) {
    return event.status;
  }

  if (now.getTime() > endDt.getTime()) {
    return "Completed";
  }

  if (event.status === "Scheduled" && now.getTime() >= startDt.getTime()) {
    return "Active";
  }

  return event.status;
}

function toMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr ?? 0);
  const m = Number(mStr ?? 0);
  return h * 60 + m;
}

function intervalsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const s1 = toMinutes(aStart);
  const e1 = toMinutes(aEnd);
  const s2 = toMinutes(bStart);
  const e2 = toMinutes(bEnd);
  return s1 < e2 && s2 < e1;
}

function expandAssignmentDates(input: CreateAssignmentInput): string[] {
  if (input.scheduleType === "daily") {
    return input.date ? [input.date] : [];
  }

  if (input.scheduleType === "weekly") {
    if (!input.startDate || !input.endDate) return [];
    const weekdays = new Set(input.weekdays ?? []);
    if (weekdays.size === 0) return [];
    const dates: string[] = [];
    const cursor = new Date(`${input.startDate}T00:00:00`);
    const end = new Date(`${input.endDate}T00:00:00`);
    while (cursor <= end && dates.length < 62) {
      if (weekdays.has(cursor.getDay())) {
        const y = cursor.getFullYear();
        const m = String(cursor.getMonth() + 1).padStart(2, "0");
        const d = String(cursor.getDate()).padStart(2, "0");
        dates.push(`${y}-${m}-${d}`);
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return dates;
  }

  if (input.scheduleType === "monthly") {
    if (!input.month) return [];
    const [yearStr, monthStr] = input.month.split("-");
    const year = Number(yearStr);
    const monthIdx = Number(monthStr) - 1;
    if (!year || monthIdx < 0 || monthIdx > 11) return [];
    const maxDay = new Date(year, monthIdx + 1, 0).getDate();
    const chosen = Array.from(new Set(input.monthDays ?? []))
      .filter((day) => day >= 1 && day <= maxDay)
      .sort((a, b) => a - b);

    return chosen.map(
      (day) =>
        `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    );
  }

  return [];
}

function appendActivity(
  activities: ManagerActivity[],
  action: string,
  detail: string,
  category: ManagerActivity["category"]
): ManagerActivity[] {
  const entry: ManagerActivity = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action,
    detail,
    timestamp: new Date().toISOString(),
    category,
  };
  return [entry, ...activities].slice(0, 20);
}

export interface ManagerDataService {
  getDashboardSnapshot(): Promise<ManagerDashboardSnapshot>;
  resetDemoState(): Promise<void>;

  // Food Menu
  listFoodItems(includeArchived?: boolean): Promise<FoodItem[]>;
  createFoodItem(input: UpsertFoodInput): Promise<FoodItem>;
  updateFoodItem(foodId: string, input: UpsertFoodInput): Promise<FoodItem>;
  updateFoodAvailability(
    foodId: string,
    availability: FoodAvailability
  ): Promise<FoodItem>;
  archiveFoodItem(foodId: string): Promise<FoodItem>;
  restoreFoodItem(foodId: string): Promise<FoodItem>;

  // Events & Event Menus
  listEvents(): Promise<RestaurantEvent[]>;
  getEventById(
    eventId: string
  ): Promise<{ event: RestaurantEvent; menuItems: EventMenuItem[] } | null>;
  createEvent(input: UpsertEventInput): Promise<RestaurantEvent>;
  updateEvent(
    eventId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent>;
  updateEventStatus(
    eventId: string,
    status: EventStatus
  ): Promise<RestaurantEvent>;
  addEventMenuItem(
    eventId: string,
    input: AddEventMenuItemInput
  ): Promise<EventMenuItem>;
  updateEventMenuItem(
    eventId: string,
    itemId: string,
    updates: Partial<
      Pick<EventMenuItem, "name" | "pricePaise" | "availability" | "description">
    >
  ): Promise<EventMenuItem>;
  removeEventMenuItem(eventId: string, itemId: string): Promise<void>;

  // Waiter Assignments
  listWaitersAndAssignments(): Promise<{
    waiters: WaiterStaffProfile[];
    assignments: WaiterAssignment[];
  }>;
  previewAssignmentConflicts(
    input: CreateAssignmentInput
  ): Promise<{ dates: string[]; conflicts: AssignmentConflict[] }>;
  createAssignments(input: CreateAssignmentInput): Promise<WaiterAssignment[]>;
  updateAssignment(
    assignmentId: string,
    updates: Partial<Pick<WaiterAssignment, "shiftType" | "zone" | "notes">>
  ): Promise<WaiterAssignment>;
  cancelAssignment(assignmentId: string): Promise<WaiterAssignment>;

  // Customers & Analytics
  listCustomersAndDining(): Promise<{
    customers: CustomerProfile[];
    orders: ManagerOrder[];
  }>;
  getCustomerById(
    customerId: string
  ): Promise<{ customer: CustomerProfile; orders: ManagerOrder[] } | null>;

  // Active Orders & Discounts
  listActiveOrders(): Promise<ManagerOrder[]>;
  updateOrderStatus(
    orderId: string,
    status: ManagerOrderStatus
  ): Promise<ManagerOrder>;
  applyOrderDiscount(input: ApplyDiscountInput): Promise<ManagerOrder>;

  // WhatsApp Broadcast (Demo Mode)
  listWhatsAppState(): Promise<{
    campaigns: WhatsAppCampaign[];
    audiences: WhatsAppAudience[];
    events: RestaurantEvent[];
    sampleCustomerName: string;
    restaurantName: string;
  }>;
  validateWhatsAppPlaceholders(messageContent: string): string[];
  saveWhatsAppCampaign(
    input: SaveWhatsAppCampaignInput,
    targetStatus: "Draft" | "Scheduled"
  ): Promise<WhatsAppCampaign>;
  simulateSendCampaign(campaignId: string): Promise<WhatsAppCampaign>;
}

function buildAudienceStats(
  customers: CustomerProfile[],
  segment: WhatsAppAudienceSegment
): WhatsAppAudience {
  const optedIn = customers.filter(
    (c) => c.consent.whatsappOptIn === "opted-in"
  );
  const optedOutCount = customers.length - optedIn.length;

  let matched: CustomerProfile[] = [];
  let label = "All Opted-In Customers";

  switch (segment) {
    case "all-opted-in":
      label = "All Opted-In Customers";
      matched = optedIn;
      break;
    case "currently-dining":
      label = "Currently Dining Customers";
      matched = optedIn.filter((c) => c.isCurrentlyDining);
      break;
    case "recently-visited":
      label = "Recently Visited Customers";
      matched = optedIn.filter((c) => {
        const daysAgo =
          (Date.now() - new Date(c.lastVisitAt).getTime()) /
          (1000 * 60 * 60 * 24);
        return daysAgo <= 14;
      });
      break;
    case "frequent":
      label = "Frequent Patrons (10+ Visits)";
      matched = optedIn.filter((c) => c.totalVisits >= 10);
      break;
    case "veg-preference":
      label = "Vegetarian Preference";
      matched = optedIn.filter(
        (c) => c.preferences.dietaryPreference === "veg"
      );
      break;
    case "non-veg-preference":
      label = "Non-Vegetarian Preference";
      matched = optedIn.filter(
        (c) =>
          c.preferences.dietaryPreference === "non-veg" ||
          c.preferences.dietaryPreference === "both"
      );
      break;
    case "celebrations":
      label = "Upcoming Birthdays & Anniversaries";
      matched = optedIn.filter((c) =>
        Boolean(c.preferences.specialOccasionDate)
      );
      break;
  }

  return {
    segment,
    label,
    eligibleCount: matched.length,
    excludedOptOutCount: optedOutCount,
    sampleRecipientNames: matched.map((c) => c.name),
  };
}

class MockManagerService implements ManagerDataService {
  async getDashboardSnapshot(): Promise<ManagerDashboardSnapshot> {
    const state = getSharedStoreState();
    const events = state.events.map((ev) => ({
      ...ev,
      status: resolveEffectiveEventStatus(ev),
    }));

    const availableFoodItems = state.foodItems.filter(
      (f) => !f.isArchived && f.availability === "available"
    ).length;

    const activeOrdersList = state.orders.filter((o) => o.status !== "Served");
    const todaySalesPaise = state.orders.reduce(
      (sum, o) => sum + o.totalPaise,
      0
    );

    const activeWaitersCount = state.waiters.filter(
      (w) => w.availabilityStatus === "Available"
    ).length;

    const ongoingEventsCount = events.filter(
      (e) => e.status === "Active"
    ).length;

    const diningSessions = state.customers
      .filter((c) => c.isCurrentlyDining)
      .map((customer) => {
        const order =
          state.orders.find((o) => o.customerId === customer.id) ??
          state.orders[0];
        return {
          sessionId: `sess_${customer.id}`,
          customer,
          order,
          tableNumber: order.tableNumber,
          waiterName: order.waiterName,
          startedAt: order.createdAt,
        };
      });

    const trendingItems = [...state.foodItems]
      .filter((item) => !item.isArchived)
      .sort((a, b) => b.ordersToday - a.ordersToday)
      .slice(0, 5);

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayAssignments = state.assignments.filter(
      (a) =>
        a.status === "Active" &&
        (a.date === todayStr || a.date === "2026-11-28")
    );

    return {
      restaurant: state.restaurant,
      manager: state.manager,
      stats: {
        totalCustomersToday: Math.max(
          diningSessions.length,
          state.customers.length
        ),
        activeOrders: activeOrdersList.length,
        availableFoodItems,
        currentlyActiveWaiters: activeWaitersCount,
        ongoingEvents: ongoingEventsCount,
        totalSalesTodayPaise: todaySalesPaise,
      },
      diningSessions,
      recentOrders: state.orders,
      trendingItems,
      upcomingAndActiveEvents: events.filter(
        (e) => e.status === "Active" || e.status === "Scheduled"
      ),
      waiters: state.waiters,
      todayAssignments,
      recentActivities: state.activities,
      notifications: state.notifications,
    };
  }

  async resetDemoState(): Promise<void> {
    resetSharedStoreState();
  }

  async listFoodItems(includeArchived = false): Promise<FoodItem[]> {
    const state = getSharedStoreState();
    return state.foodItems.filter((item) =>
      includeArchived ? true : !item.isArchived
    );
  }

  async createFoodItem(input: UpsertFoodInput): Promise<FoodItem> {
    const trimmedName = input.name.trim();
    const trimmedDesc = input.description.trim();

    if (!trimmedName) {
      throw new ManagerDomainError("VALIDATION", "Food name is mandatory.");
    }
    if (!input.category) {
      throw new ManagerDomainError("VALIDATION", "Food category is mandatory.");
    }
    if (!Number.isFinite(input.pricePaise) || input.pricePaise <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Price must be greater than zero."
      );
    }
    if (trimmedDesc.length > 280) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Description must be 280 characters or fewer."
      );
    }

    const now = new Date().toISOString();
    const created: FoodItem = {
      id: `dish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      description: trimmedDesc || "House specialty prepared fresh to order.",
      category: input.category,
      pricePaise: Math.round(input.pricePaise),
      image: input.image?.trim() || "/images/hero-dish.jpg",
      dietary: input.dietary,
      ingredients: input.ingredients.filter(Boolean),
      prepTimeMinutes: Math.max(1, Math.round(input.prepTimeMinutes || 12)),
      spiceLevel: input.spiceLevel,
      customizationOptions: input.customizationOptions.filter(Boolean),
      availability: input.availability,
      popularityScore: 75,
      ordersToday: 0,
      ordersWeek: 0,
      ordersMonth: 0,
      isBudgetFriendly: input.pricePaise <= 32000,
      isDessert: input.category === "Desserts",
      hasHistoricalOrders: false,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };

    updateSharedStoreState((state) => ({
      ...state,
      foodItems: [created, ...state.foodItems],
      activities: appendActivity(
        state.activities,
        "Menu Item Added",
        `Added ${created.name} (${created.category}) to main menu.`,
        "menu"
      ),
    }));

    return created;
  }

  async updateFoodItem(
    foodId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem> {
    if (!input.name.trim()) {
      throw new ManagerDomainError("VALIDATION", "Food name is mandatory.");
    }
    if (input.pricePaise <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Price must be greater than zero."
      );
    }
    if (input.description.trim().length > 280) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Description must be 280 characters or fewer."
      );
    }

    let updatedItem: FoodItem | null = null;
    updateSharedStoreState((state) => ({
      ...state,
      foodItems: state.foodItems.map((item) => {
        if (item.id !== foodId) return item;
        updatedItem = {
          ...item,
          name: input.name.trim(),
          description: input.description.trim(),
          category: input.category,
          pricePaise: Math.round(input.pricePaise),
          image: input.image?.trim() || item.image,
          dietary: input.dietary,
          ingredients: input.ingredients.filter(Boolean),
          prepTimeMinutes: Math.max(1, Math.round(input.prepTimeMinutes || 12)),
          spiceLevel: input.spiceLevel,
          customizationOptions: input.customizationOptions.filter(Boolean),
          availability: input.availability,
          isBudgetFriendly: input.pricePaise <= 32000,
          isDessert: input.category === "Desserts",
          updatedAt: new Date().toISOString(),
        };
        return updatedItem;
      }),
      activities: appendActivity(
        state.activities,
        "Menu Item Updated",
        `Updated details for ${input.name.trim()}.`,
        "menu"
      ),
    }));

    if (!updatedItem) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }
    return updatedItem;
  }

  async updateFoodAvailability(
    foodId: string,
    availability: FoodAvailability
  ): Promise<FoodItem> {
    let updatedItem: FoodItem | null = null;
    updateSharedStoreState((state) => {
      const nextFood = state.foodItems.map((item) => {
        if (item.id !== foodId) return item;
        updatedItem = {
          ...item,
          availability,
          updatedAt: new Date().toISOString(),
        };
        return updatedItem;
      });
      return {
        ...state,
        foodItems: nextFood,
        activities: updatedItem
          ? appendActivity(
              state.activities,
              "Availability Updated",
              `Marked ${updatedItem.name} as ${availability}.`,
              "menu"
            )
          : state.activities,
      };
    });

    if (!updatedItem) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }
    return updatedItem;
  }

  async archiveFoodItem(foodId: string): Promise<FoodItem> {
    let archivedItem: FoodItem | null = null;
    updateSharedStoreState((state) => {
      const nextFood = state.foodItems.map((item) => {
        if (item.id !== foodId) return item;
        archivedItem = {
          ...item,
          isArchived: true,
          availability: "unavailable",
          updatedAt: new Date().toISOString(),
        };
        return archivedItem;
      });
      return {
        ...state,
        foodItems: nextFood,
        activities: archivedItem
          ? appendActivity(
              state.activities,
              "Menu Item Archived",
              `Archived ${archivedItem.name} while preserving historical order records.`,
              "menu"
            )
          : state.activities,
      };
    });

    if (!archivedItem) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }
    return archivedItem;
  }

  async restoreFoodItem(foodId: string): Promise<FoodItem> {
    let restoredItem: FoodItem | null = null;
    updateSharedStoreState((state) => {
      const nextFood = state.foodItems.map((item) => {
        if (item.id !== foodId) return item;
        restoredItem = {
          ...item,
          isArchived: false,
          availability: "available",
          updatedAt: new Date().toISOString(),
        };
        return restoredItem;
      });
      return {
        ...state,
        foodItems: nextFood,
      };
    });

    if (!restoredItem) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }
    return restoredItem;
  }

  async listEvents(): Promise<RestaurantEvent[]> {
    const state = getSharedStoreState();
    return state.events.map((ev) => ({
      ...ev,
      status: resolveEffectiveEventStatus(ev),
    }));
  }

  async getEventById(
    eventId: string
  ): Promise<{ event: RestaurantEvent; menuItems: EventMenuItem[] } | null> {
    const state = getSharedStoreState();
    const raw = state.events.find((e) => e.id === eventId);
    if (!raw) return null;

    return {
      event: {
        ...raw,
        status: resolveEffectiveEventStatus(raw),
      },
      menuItems: state.eventMenuItems.filter((item) => item.eventId === eventId),
    };
  }

  async createEvent(input: UpsertEventInput): Promise<RestaurantEvent> {
    if (!input.name.trim()) {
      throw new ManagerDomainError("VALIDATION", "Event name is required.");
    }
    if (!input.startDate || !input.endDate) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Start date and end date are required."
      );
    }
    if (input.endDate < input.startDate) {
      throw new ManagerDomainError(
        "VALIDATION",
        "End date must not be earlier than start date."
      );
    }
    if (
      input.endDate === input.startDate &&
      toMinutes(input.endTime) <= toMinutes(input.startTime)
    ) {
      throw new ManagerDomainError(
        "VALIDATION",
        "For single-day events, end time must be later than start time."
      );
    }

    const created: RestaurantEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      description: input.description.trim(),
      bannerImage: input.bannerImage?.trim() || "/images/dining-experience.jpg",
      eventType: input.eventType,
      startDate: input.startDate,
      endDate: input.endDate,
      startTime: input.startTime,
      endTime: input.endTime,
      branch: input.branch.trim() || "Durgapur",
      status: input.status,
      expectedPopularity: Math.min(100, Math.max(10, input.expectedPopularity)),
      actualPopularity: input.status === "Active" ? 80 : 0,
      createdAt: new Date().toISOString(),
    };

    updateSharedStoreState((state) => ({
      ...state,
      events: [created, ...state.events],
      activities: appendActivity(
        state.activities,
        "Event Created",
        `Created ${created.name} (${created.status}).`,
        "event"
      ),
    }));

    return {
      ...created,
      status: resolveEffectiveEventStatus(created),
    };
  }

  async updateEvent(
    eventId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent> {
    if (input.endDate < input.startDate) {
      throw new ManagerDomainError(
        "VALIDATION",
        "End date must not be earlier than start date."
      );
    }

    const currentState = getSharedStoreState();
    const existing = currentState.events.find((ev) => ev.id === eventId);
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Event not found.");
    }

    const updated: RestaurantEvent = {
      ...existing,
      name: input.name.trim(),
      description: input.description.trim(),
      bannerImage: input.bannerImage?.trim() || existing.bannerImage,
      eventType: input.eventType,
      startDate: input.startDate,
      endDate: input.endDate,
      startTime: input.startTime,
      endTime: input.endTime,
      branch: input.branch.trim() || existing.branch,
      status: input.status,
      expectedPopularity: input.expectedPopularity,
    };

    updateSharedStoreState((state) => ({
      ...state,
      events: state.events.map((ev) => (ev.id === eventId ? updated : ev)),
    }));

    return {
      ...updated,
      status: resolveEffectiveEventStatus(updated),
    };
  }

  async updateEventStatus(
    eventId: string,
    nextStatus: EventStatus
  ): Promise<RestaurantEvent> {
    const currentState = getSharedStoreState();
    const existing = currentState.events.find((e) => e.id === eventId);
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Event not found.");
    }

    const effectiveCurrent = resolveEffectiveEventStatus(existing);
    if (
      (effectiveCurrent === "Completed" || effectiveCurrent === "Cancelled") &&
      nextStatus === "Active"
    ) {
      throw new ManagerDomainError(
        "INVALID_TRANSITION",
        `${effectiveCurrent} events cannot be reactivated directly. Edit the event dates and schedule it again.`
      );
    }

    const updated: RestaurantEvent = { ...existing, status: nextStatus };
    updateSharedStoreState((state) => ({
      ...state,
      events: state.events.map((ev) => (ev.id === eventId ? updated : ev)),
      activities: appendActivity(
        state.activities,
        "Event Status Updated",
        `Changed ${existing.name} status to ${nextStatus}.`,
        "event"
      ),
    }));

    return {
      ...updated,
      status: resolveEffectiveEventStatus(updated),
    };
  }

  async addEventMenuItem(
    eventId: string,
    input: AddEventMenuItemInput
  ): Promise<EventMenuItem> {
    if (!input.name.trim() || input.pricePaise <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Event dish name and positive price are required."
      );
    }

    const created: EventMenuItem = {
      id: `evmi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      eventId,
      sourceFoodItemId: input.sourceFoodItemId,
      name: input.name.trim(),
      description:
        input.description.trim() || "Limited-edition event specialty.",
      category: input.category,
      pricePaise: Math.round(input.pricePaise),
      dietary: input.dietary,
      image: input.image?.trim() || "/images/hero-dish.jpg",
      availability: input.availability,
      isEventExclusive: !input.sourceFoodItemId,
    };

    updateSharedStoreState((state) => ({
      ...state,
      eventMenuItems: [created, ...state.eventMenuItems],
      activities: appendActivity(
        state.activities,
        "Event Menu Updated",
        `Added ${created.name} to event menu.`,
        "event"
      ),
    }));

    return created;
  }

  async updateEventMenuItem(
    eventId: string,
    itemId: string,
    updates: Partial<
      Pick<EventMenuItem, "name" | "pricePaise" | "availability" | "description">
    >
  ): Promise<EventMenuItem> {
    if (updates.pricePaise !== undefined && updates.pricePaise <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Event item price must be greater than zero."
      );
    }

    let updatedItem: EventMenuItem | null = null;
    updateSharedStoreState((state) => ({
      ...state,
      eventMenuItems: state.eventMenuItems.map((item) => {
        if (item.eventId !== eventId || item.id !== itemId) return item;
        updatedItem = { ...item, ...updates };
        return updatedItem;
      }),
    }));

    if (!updatedItem) {
      throw new ManagerDomainError("NOT_FOUND", "Event menu item not found.");
    }
    return updatedItem;
  }

  async removeEventMenuItem(eventId: string, itemId: string): Promise<void> {
    updateSharedStoreState((state) => ({
      ...state,
      eventMenuItems: state.eventMenuItems.filter(
        (item) => !(item.eventId === eventId && item.id === itemId)
      ),
    }));
  }

  async listWaitersAndAssignments(): Promise<{
    waiters: WaiterStaffProfile[];
    assignments: WaiterAssignment[];
  }> {
    const state = getSharedStoreState();
    return {
      waiters: state.waiters,
      assignments: state.assignments,
    };
  }

  async previewAssignmentConflicts(
    input: CreateAssignmentInput
  ): Promise<{ dates: string[]; conflicts: AssignmentConflict[] }> {
    const state = getSharedStoreState();
    const waiter = state.waiters.find((w) => w.id === input.waiterId);
    const shiftDef =
      SHIFT_DEFINITIONS.find((s) => s.name === input.shiftType) ??
      SHIFT_DEFINITIONS[0];

    const dates = expandAssignmentDates(input);
    const conflicts: AssignmentConflict[] = [];

    if (!waiter) {
      return {
        dates,
        conflicts: [
          {
            waiterId: input.waiterId,
            date: dates[0] ?? "",
            reason: "Selected waiter does not exist.",
          },
        ],
      };
    }

    if (waiter.availabilityStatus !== "Available") {
      return {
        dates,
        conflicts: [
          {
            waiterId: waiter.id,
            date: dates[0] ?? "",
            reason: `${waiter.name} is currently marked "${waiter.availabilityStatus}" and cannot be scheduled.`,
          },
        ],
      };
    }

    const activeForWaiter = state.assignments.filter(
      (a) => a.waiterId === waiter.id && a.status === "Active"
    );

    for (const date of dates) {
      const sameDay = activeForWaiter.filter((a) => a.date === date);
      for (const existing of sameDay) {
        if (existing.shiftType === input.shiftType) {
          conflicts.push({
            waiterId: waiter.id,
            date,
            reason: `Duplicate ${input.shiftType} shift already assigned on ${date}.`,
            conflictingAssignment: existing,
          });
        } else if (
          intervalsOverlap(
            shiftDef.startTime,
            shiftDef.endTime,
            existing.startTime,
            existing.endTime
          )
        ) {
          conflicts.push({
            waiterId: waiter.id,
            date,
            reason: `Overlaps with ${existing.shiftType} shift (${existing.startTime}–${existing.endTime}) on ${date}.`,
            conflictingAssignment: existing,
          });
        }
      }
    }

    return { dates, conflicts };
  }

  async createAssignments(
    input: CreateAssignmentInput
  ): Promise<WaiterAssignment[]> {
    const { dates, conflicts } = await this.previewAssignmentConflicts(input);

    if (dates.length === 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Select at least one valid shift date."
      );
    }

    if (conflicts.length > 0) {
      throw new ManagerDomainError("CONFLICT", conflicts[0].reason);
    }

    const shiftDef =
      SHIFT_DEFINITIONS.find((s) => s.name === input.shiftType) ??
      SHIFT_DEFINITIONS[0];
    const seriesId =
      input.scheduleType !== "daily" ? `ser_${Date.now()}` : undefined;
    const now = new Date().toISOString();

    const createdRecords: WaiterAssignment[] = dates.map((date) => ({
      id: `asg_${date}_${Math.random().toString(36).slice(2, 7)}`,
      waiterId: input.waiterId,
      date,
      shiftType: input.shiftType,
      startTime: shiftDef.startTime,
      endTime: shiftDef.endTime,
      zone: input.zone.trim() || "Main Dining",
      scheduleType: input.scheduleType,
      seriesId,
      notes: input.notes?.trim() || undefined,
      status: "Active",
      createdAt: now,
    }));

    updateSharedStoreState((state) => {
      const waiter = state.waiters.find((w) => w.id === input.waiterId);
      return {
        ...state,
        assignments: [...createdRecords, ...state.assignments],
        activities: appendActivity(
          state.activities,
          "Waiter Shift Assigned",
          `Assigned ${waiter?.name ?? "Waiter"} to ${createdRecords.length} ${input.shiftType} shift(s).`,
          "assignment"
        ),
      };
    });

    return createdRecords;
  }

  async updateAssignment(
    assignmentId: string,
    updates: Partial<Pick<WaiterAssignment, "shiftType" | "zone" | "notes">>
  ): Promise<WaiterAssignment> {
    const state = getSharedStoreState();
    const target = state.assignments.find((a) => a.id === assignmentId);
    if (!target) {
      throw new ManagerDomainError("NOT_FOUND", "Assignment not found.");
    }

    const nextShiftType = updates.shiftType ?? target.shiftType;
    const shiftDef =
      SHIFT_DEFINITIONS.find((s) => s.name === nextShiftType) ??
      SHIFT_DEFINITIONS[0];

    const othersSameDay = state.assignments.filter(
      (a) =>
        a.id !== assignmentId &&
        a.waiterId === target.waiterId &&
        a.date === target.date &&
        a.status === "Active"
    );

    for (const existing of othersSameDay) {
      if (
        existing.shiftType === nextShiftType ||
        intervalsOverlap(
          shiftDef.startTime,
          shiftDef.endTime,
          existing.startTime,
          existing.endTime
        )
      ) {
        throw new ManagerDomainError(
          "CONFLICT",
          `Cannot update: overlaps with ${existing.shiftType} shift on ${target.date}.`
        );
      }
    }

    const updated: WaiterAssignment = {
      ...target,
      shiftType: nextShiftType,
      startTime: shiftDef.startTime,
      endTime: shiftDef.endTime,
      zone: updates.zone !== undefined ? updates.zone : target.zone,
      notes: updates.notes !== undefined ? updates.notes : target.notes,
    };

    updateSharedStoreState((s) => ({
      ...s,
      assignments: s.assignments.map((a) =>
        a.id === assignmentId ? updated : a
      ),
    }));

    return updated;
  }

  async cancelAssignment(assignmentId: string): Promise<WaiterAssignment> {
    let cancelled: WaiterAssignment | null = null;
    updateSharedStoreState((state) => ({
      ...state,
      assignments: state.assignments.map((a) => {
        if (a.id !== assignmentId) return a;
        cancelled = { ...a, status: "Cancelled" };
        return cancelled;
      }),
      activities: cancelled
        ? appendActivity(
            state.activities,
            "Assignment Cancelled",
            `Cancelled ${cancelled.shiftType} shift on ${cancelled.date}.`,
            "assignment"
          )
        : state.activities,
    }));

    if (!cancelled) {
      throw new ManagerDomainError("NOT_FOUND", "Assignment not found.");
    }
    return cancelled;
  }

  async listCustomersAndDining(): Promise<{
    customers: CustomerProfile[];
    orders: ManagerOrder[];
  }> {
    const state = getSharedStoreState();
    return {
      customers: state.customers,
      orders: state.orders,
    };
  }

  async getCustomerById(
    customerId: string
  ): Promise<{ customer: CustomerProfile; orders: ManagerOrder[] } | null> {
    const state = getSharedStoreState();
    const customer = state.customers.find((c) => c.id === customerId);
    if (!customer) return null;
    return {
      customer,
      orders: state.orders.filter((o) => o.customerId === customerId),
    };
  }

  async listActiveOrders(): Promise<ManagerOrder[]> {
    const state = getSharedStoreState();
    return state.orders;
  }

  async updateOrderStatus(
    orderId: string,
    status: ManagerOrderStatus
  ): Promise<ManagerOrder> {
    let updated: ManagerOrder | null = null;
    updateSharedStoreState((state) => ({
      ...state,
      orders: state.orders.map((order) => {
        if (order.id !== orderId) return order;
        updated = { ...order, status };
        return updated;
      }),
      activities: updated
        ? appendActivity(
            state.activities,
            "Order Status Updated",
            `Order #${orderId} marked ${status}.`,
            "discount"
          )
        : state.activities,
    }));

    if (!updated) {
      throw new ManagerDomainError("NOT_FOUND", "Order not found.");
    }
    return updated;
  }

  async applyOrderDiscount(input: ApplyDiscountInput): Promise<ManagerOrder> {
    const state = getSharedStoreState();
    const target = state.orders.find((o) => o.id === input.orderId);
    if (!target) {
      throw new ManagerDomainError("NOT_FOUND", "Order not found.");
    }
    if (target.discounts.length > 0) {
      throw new ManagerDomainError(
        "DUPLICATE_DISCOUNT",
        "An order-level discount has already been applied to this ticket."
      );
    }
    if (!input.reason.trim()) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Please provide a reason for applying the discount."
      );
    }
    if (!Number.isFinite(input.value) || input.value <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Discount value must be greater than zero."
      );
    }

    let discountAmountPaise = 0;
    if (input.type === "percentage") {
      if (input.value > 100) {
        throw new ManagerDomainError(
          "VALIDATION",
          "Percentage discount cannot exceed 100%."
        );
      }
      discountAmountPaise = Math.round(
        (target.subtotalPaise * input.value) / 100
      );
    } else {
      const fixedPaise = Math.round(input.value);
      if (fixedPaise > target.subtotalPaise) {
        throw new ManagerDomainError(
          "VALIDATION",
          "Fixed discount cannot exceed the order subtotal."
        );
      }
      discountAmountPaise = fixedPaise;
    }

    const discountedSubtotal = Math.max(
      0,
      target.subtotalPaise - discountAmountPaise
    );
    const taxPaise = Math.round(
      (discountedSubtotal * state.restaurant.taxRatePercent) / 100
    );
    const totalPaise = discountedSubtotal + taxPaise;

    const discountRecord: OrderDiscount = {
      id: `dsc_${Date.now()}`,
      orderId: target.id,
      type: input.type,
      value: input.value,
      discountAmountPaise,
      reason: input.reason.trim(),
      managerNote: input.managerNote?.trim() || undefined,
      appliedByManager: state.manager.name,
      appliedAt: new Date().toISOString(),
    };

    const updatedOrder: ManagerOrder = {
      ...target,
      discountAmountPaise,
      taxPaise,
      totalPaise,
      discounts: [discountRecord, ...target.discounts],
    };

    updateSharedStoreState((s) => ({
      ...s,
      orders: s.orders.map((order) =>
        order.id === target.id ? updatedOrder : order
      ),
      activities: appendActivity(
        s.activities,
        "Order Discount Applied",
        `Applied ${input.type === "percentage" ? `${input.value}%` : `₹${(discountAmountPaise / 100).toFixed(0)}`} discount on #${target.id} (${input.reason.trim()}).`,
        "discount"
      ),
    }));

    return updatedOrder;
  }

  async listWhatsAppState(): Promise<{
    campaigns: WhatsAppCampaign[];
    audiences: WhatsAppAudience[];
    events: RestaurantEvent[];
    sampleCustomerName: string;
    restaurantName: string;
  }> {
    const state = getSharedStoreState();
    const segments: WhatsAppAudienceSegment[] = [
      "all-opted-in",
      "currently-dining",
      "recently-visited",
      "frequent",
      "veg-preference",
      "non-veg-preference",
      "celebrations",
    ];
    const audiences = segments.map((seg) =>
      buildAudienceStats(state.customers, seg)
    );
    const sampleOptedIn =
      state.customers.find((c) => c.consent.whatsappOptIn === "opted-in")
        ?.name ?? "Valued Guest";

    return {
      campaigns: state.whatsappCampaigns,
      audiences,
      events: state.events.map((e) => ({
        ...e,
        status: resolveEffectiveEventStatus(e),
      })),
      sampleCustomerName: sampleOptedIn,
      restaurantName: state.restaurant.name,
    };
  }

  validateWhatsAppPlaceholders(messageContent: string): string[] {
    const matches = messageContent.matchAll(/\{\{([a-zA-Z0-9_]+)\}\}/g);
    const invalid: string[] = [];
    const allowed = new Set<string>(SUPPORTED_WHATSAPP_PLACEHOLDERS);

    for (const m of matches) {
      const key = m[1];
      if (!allowed.has(key) && !invalid.includes(key)) {
        invalid.push(key);
      }
    }
    return invalid;
  }

  async saveWhatsAppCampaign(
    input: SaveWhatsAppCampaignInput,
    targetStatus: "Draft" | "Scheduled"
  ): Promise<WhatsAppCampaign> {
    if (!input.name.trim()) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Campaign name is required."
      );
    }
    if (!input.messageContent.trim()) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Message content cannot be empty."
      );
    }
    if (targetStatus === "Scheduled" && !input.scheduledFor) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Please choose a scheduled date & time before scheduling."
      );
    }

    const invalidPlaceholders = this.validateWhatsAppPlaceholders(
      input.messageContent
    );
    if (invalidPlaceholders.length > 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        `Unsupported placeholder(s): ${invalidPlaceholders.map((p) => `{{${p}}}`).join(", ")}`
      );
    }

    const state = getSharedStoreState();
    const audience = buildAudienceStats(state.customers, input.audienceSegment);
    if (audience.eligibleCount === 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "No opted-in customers match this audience segment."
      );
    }

    const now = new Date().toISOString();
    const campaign: WhatsAppCampaign = {
      id: input.id || `cmp_${Date.now()}`,
      name: input.name.trim(),
      campaignType: input.campaignType,
      audienceSegment: input.audienceSegment,
      messageContent: input.messageContent.trim(),
      linkedEventId: input.linkedEventId || undefined,
      promotionalOffer: input.promotionalOffer?.trim() || undefined,
      scheduledFor: input.scheduledFor || undefined,
      status: targetStatus,
      recipientCount: audience.eligibleCount,
      deliveredCount: 0,
      failedCount: 0,
      createdAt: now,
    };

    updateSharedStoreState((s) => {
      const exists = s.whatsappCampaigns.some((c) => c.id === campaign.id);
      const nextCampaigns = exists
        ? s.whatsappCampaigns.map((c) => (c.id === campaign.id ? campaign : c))
        : [campaign, ...s.whatsappCampaigns];

      return {
        ...s,
        whatsappCampaigns: nextCampaigns,
        activities: appendActivity(
          s.activities,
          targetStatus === "Scheduled"
            ? "Broadcast Scheduled"
            : "Broadcast Draft Saved",
          `${campaign.name} (${campaign.recipientCount} opted-in recipients).`,
          "whatsapp"
        ),
      };
    });

    return campaign;
  }

  async simulateSendCampaign(campaignId: string): Promise<WhatsAppCampaign> {
    await new Promise((resolve) => setTimeout(resolve, 650));

    const state = getSharedStoreState();
    const target = state.whatsappCampaigns.find((c) => c.id === campaignId);
    if (!target) {
      throw new ManagerDomainError("NOT_FOUND", "Campaign not found.");
    }

    const audience = buildAudienceStats(
      state.customers,
      target.audienceSegment
    );
    const total = audience.eligibleCount;
    const delivered = total;
    const failed = 0;

    const updated: WhatsAppCampaign = {
      ...target,
      status: "Simulated Sent",
      recipientCount: total,
      deliveredCount: delivered,
      failedCount: failed,
      sentAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      whatsappCampaigns: s.whatsappCampaigns.map((c) =>
        c.id === campaignId ? updated : c
      ),
      activities: appendActivity(
        s.activities,
        "WhatsApp Demo Broadcast",
        `Simulated send for "${target.name}" to ${delivered}/${total} opted-in recipients.`,
        "whatsapp"
      ),
    }));

    return updated;
  }
}

/**
 * Future Go backend manager service backed by centralized apiClient.
 */
class ApiManagerService implements ManagerDataService {
  async getDashboardSnapshot(): Promise<ManagerDashboardSnapshot> {
    const res = await apiClient.get<ManagerDashboardSnapshot>(
      API_ENDPOINTS.manager.dashboard
    );
    return res.data;
  }

  async resetDemoState(): Promise<void> {
    return Promise.resolve();
  }

  async listFoodItems(): Promise<FoodItem[]> {
    const res = await apiClient.get<FoodItem[]>(
      API_ENDPOINTS.manager.food.list
    );
    return res.data;
  }

  async createFoodItem(input: UpsertFoodInput): Promise<FoodItem> {
    const res = await apiClient.post<FoodItem>(
      API_ENDPOINTS.manager.food.create,
      input
    );
    return res.data;
  }

  async updateFoodItem(
    foodId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem> {
    const res = await apiClient.put<FoodItem>(
      API_ENDPOINTS.manager.food.update(foodId),
      input
    );
    return res.data;
  }

  async updateFoodAvailability(
    foodId: string,
    availability: FoodAvailability
  ): Promise<FoodItem> {
    const res = await apiClient.patch<FoodItem>(
      API_ENDPOINTS.manager.food.availability(foodId),
      { availability }
    );
    return res.data;
  }

  async archiveFoodItem(foodId: string): Promise<FoodItem> {
    const res = await apiClient.delete<FoodItem>(
      API_ENDPOINTS.manager.food.archive(foodId)
    );
    return res.data;
  }

  async restoreFoodItem(foodId: string): Promise<FoodItem> {
    const res = await apiClient.patch<FoodItem>(
      API_ENDPOINTS.manager.food.availability(foodId),
      { availability: "available" }
    );
    return res.data;
  }

  async listEvents(): Promise<RestaurantEvent[]> {
    const res = await apiClient.get<RestaurantEvent[]>(
      API_ENDPOINTS.manager.events.list
    );
    return res.data;
  }

  async getEventById(
    eventId: string
  ): Promise<{ event: RestaurantEvent; menuItems: EventMenuItem[] } | null> {
    const [evRes, menuRes] = await Promise.all([
      apiClient.get<RestaurantEvent>(
        API_ENDPOINTS.manager.events.detail(eventId)
      ),
      apiClient.get<EventMenuItem[]>(
        API_ENDPOINTS.manager.events.menuList(eventId)
      ),
    ]);
    return { event: evRes.data, menuItems: menuRes.data };
  }

  async createEvent(input: UpsertEventInput): Promise<RestaurantEvent> {
    const res = await apiClient.post<RestaurantEvent>(
      API_ENDPOINTS.manager.events.create,
      input
    );
    return res.data;
  }

  async updateEvent(
    eventId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent> {
    const res = await apiClient.put<RestaurantEvent>(
      API_ENDPOINTS.manager.events.update(eventId),
      input
    );
    return res.data;
  }

  async updateEventStatus(
    eventId: string,
    status: EventStatus
  ): Promise<RestaurantEvent> {
    const res = await apiClient.patch<RestaurantEvent>(
      API_ENDPOINTS.manager.events.status(eventId),
      { status }
    );
    return res.data;
  }

  async addEventMenuItem(
    eventId: string,
    input: AddEventMenuItemInput
  ): Promise<EventMenuItem> {
    const res = await apiClient.post<EventMenuItem>(
      API_ENDPOINTS.manager.events.menuAdd(eventId),
      input
    );
    return res.data;
  }

  async updateEventMenuItem(
    eventId: string,
    itemId: string,
    updates: Partial<
      Pick<EventMenuItem, "name" | "pricePaise" | "availability" | "description">
    >
  ): Promise<EventMenuItem> {
    const res = await apiClient.put<EventMenuItem>(
      API_ENDPOINTS.manager.events.menuUpdate(eventId, itemId),
      updates
    );
    return res.data;
  }

  async removeEventMenuItem(eventId: string, itemId: string): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.manager.events.menuRemove(eventId, itemId)
    );
  }

  async listWaitersAndAssignments(): Promise<{
    waiters: WaiterStaffProfile[];
    assignments: WaiterAssignment[];
  }> {
    const [wRes, aRes] = await Promise.all([
      apiClient.get<WaiterStaffProfile[]>(
        API_ENDPOINTS.manager.assignments.waiters
      ),
      apiClient.get<WaiterAssignment[]>(
        API_ENDPOINTS.manager.assignments.list
      ),
    ]);
    return { waiters: wRes.data, assignments: aRes.data };
  }

  async previewAssignmentConflicts(
    input: CreateAssignmentInput
  ): Promise<{ dates: string[]; conflicts: AssignmentConflict[] }> {
    const res = await apiClient.get<{
      dates: string[];
      conflicts: AssignmentConflict[];
    }>(API_ENDPOINTS.manager.assignments.conflicts, {
      params: { waiterId: input.waiterId, shiftType: input.shiftType },
    });
    return res.data;
  }

  async createAssignments(
    input: CreateAssignmentInput
  ): Promise<WaiterAssignment[]> {
    const res = await apiClient.post<WaiterAssignment[]>(
      API_ENDPOINTS.manager.assignments.create,
      input
    );
    return res.data;
  }

  async updateAssignment(
    assignmentId: string,
    updates: Partial<Pick<WaiterAssignment, "shiftType" | "zone" | "notes">>
  ): Promise<WaiterAssignment> {
    const res = await apiClient.put<WaiterAssignment>(
      API_ENDPOINTS.manager.assignments.update(assignmentId),
      updates
    );
    return res.data;
  }

  async cancelAssignment(assignmentId: string): Promise<WaiterAssignment> {
    const res = await apiClient.delete<WaiterAssignment>(
      API_ENDPOINTS.manager.assignments.remove(assignmentId)
    );
    return res.data;
  }

  async listCustomersAndDining(): Promise<{
    customers: CustomerProfile[];
    orders: ManagerOrder[];
  }> {
    const [cRes, oRes] = await Promise.all([
      apiClient.get<CustomerProfile[]>(API_ENDPOINTS.manager.customers.list),
      apiClient.get<ManagerOrder[]>(API_ENDPOINTS.manager.orders.active),
    ]);
    return { customers: cRes.data, orders: oRes.data };
  }

  async getCustomerById(
    customerId: string
  ): Promise<{ customer: CustomerProfile; orders: ManagerOrder[] } | null> {
    const res = await apiClient.get<{
      customer: CustomerProfile;
      orders: ManagerOrder[];
    }>(API_ENDPOINTS.manager.customers.detail(customerId));
    return res.data;
  }

  async listActiveOrders(): Promise<ManagerOrder[]> {
    const res = await apiClient.get<ManagerOrder[]>(
      API_ENDPOINTS.manager.orders.active
    );
    return res.data;
  }

  async updateOrderStatus(
    orderId: string,
    status: ManagerOrderStatus
  ): Promise<ManagerOrder> {
    const res = await apiClient.patch<ManagerOrder>(
      API_ENDPOINTS.manager.orders.detail(orderId),
      { status }
    );
    return res.data;
  }

  async applyOrderDiscount(input: ApplyDiscountInput): Promise<ManagerOrder> {
    const res = await apiClient.post<ManagerOrder>(
      API_ENDPOINTS.manager.orders.applyDiscount(input.orderId),
      input
    );
    return res.data;
  }

  async listWhatsAppState(): Promise<{
    campaigns: WhatsAppCampaign[];
    audiences: WhatsAppAudience[];
    events: RestaurantEvent[];
    sampleCustomerName: string;
    restaurantName: string;
  }> {
    const [cRes, aRes, eRes] = await Promise.all([
      apiClient.get<WhatsAppCampaign[]>(
        API_ENDPOINTS.manager.whatsapp.campaigns
      ),
      apiClient.get<WhatsAppAudience[]>(
        API_ENDPOINTS.manager.whatsapp.audience
      ),
      apiClient.get<RestaurantEvent[]>(API_ENDPOINTS.manager.events.list),
    ]);
    return {
      campaigns: cRes.data,
      audiences: aRes.data,
      events: eRes.data,
      sampleCustomerName: "Guest",
      restaurantName: "The Urban Kitchen",
    };
  }

  validateWhatsAppPlaceholders(): string[] {
    return [];
  }

  async saveWhatsAppCampaign(
    input: SaveWhatsAppCampaignInput,
    targetStatus: "Draft" | "Scheduled"
  ): Promise<WhatsAppCampaign> {
    const res = await apiClient.post<WhatsAppCampaign>(
      API_ENDPOINTS.manager.whatsapp.createCampaign,
      { ...input, status: targetStatus }
    );
    return res.data;
  }

  async simulateSendCampaign(campaignId: string): Promise<WhatsAppCampaign> {
    const res = await apiClient.post<WhatsAppCampaign>(
      API_ENDPOINTS.manager.whatsapp.simulateSend(campaignId)
    );
    return res.data;
  }
}

let cachedManagerService: ManagerDataService | null = null;

export function getManagerService(): ManagerDataService {
  if (!cachedManagerService) {
    cachedManagerService =
      appConfig.authMode === "api"
        ? new ApiManagerService()
        : new MockManagerService();
  }
  return cachedManagerService;
}
