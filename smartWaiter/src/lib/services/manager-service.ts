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
  BranchStatus,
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
  RestaurantBranch,
  RestaurantEvent,
  RestaurantTable,
  SharedPocState,
  ShiftType,
  SpiceLevel,
  TableOverviewItem,
  TableStatus,
  TableType,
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
  date?: string;
  startDate?: string;
  endDate?: string;
  weekdays?: number[];
  month?: string;
  monthDays?: number[];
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

export interface UpsertBranchInput {
  name: string;
  code: string;
  address: string;
  contactNumber?: string;
  status: BranchStatus;
}

export interface UpsertTableInput {
  tableNumber: string;
  capacity: number;
  type: TableType;
  floorSection?: string;
  description?: string;
  status: TableStatus;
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

  const startDt = new Date(
    `${event.startDate}T${event.startTime || "00:00"}:00+05:30`
  );
  const endDt = new Date(
    `${event.endDate}T${event.endTime || "23:59"}:00+05:30`
  );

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

function assertAuthorizedBranch(
  state: SharedPocState,
  branchId: string
): RestaurantBranch {
  if (!state.manager.authorizedBranchIds.includes(branchId)) {
    throw new ManagerDomainError(
      "FORBIDDEN_BRANCH",
      "You do not have permission to access this restaurant branch."
    );
  }
  const branch = state.branches.find((b) => b.id === branchId);
  if (!branch) {
    throw new ManagerDomainError("NOT_FOUND", "Selected branch was not found.");
  }
  return branch;
}

function resolveBranchFoodItem(
  state: SharedPocState,
  branchId: string,
  item: FoodItem
): FoodItem {
  const override = state.branchFoodOverrides.find(
    (o) => o.branchId === branchId && o.foodItemId === item.id
  );
  if (!override) return item;
  return {
    ...item,
    pricePaise: override.pricePaise,
    availability: override.availability,
    isBudgetFriendly: override.pricePaise <= 32000,
  };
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
  branchId: string,
  action: string,
  detail: string,
  category: ManagerActivity["category"]
): ManagerActivity[] {
  const entry: ManagerActivity = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    branchId,
    action,
    detail,
    timestamp: new Date().toISOString(),
    category,
  };
  return [entry, ...activities].slice(0, 30);
}

function buildAudienceStats(
  customers: CustomerProfile[],
  branchId: string,
  segment: WhatsAppAudienceSegment
): WhatsAppAudience {
  const branchCustomers = customers.filter(
    (c) =>
      c.currentBranchId === branchId ||
      c.branchVisits.some((bv) => bv.branchId === branchId)
  );
  const optedIn = branchCustomers.filter(
    (c) => c.consent.whatsappOptIn === "opted-in"
  );
  const optedOutCount = branchCustomers.length - optedIn.length;

  let matched: CustomerProfile[] = [];
  let label = "All Opted-In Customers";

  switch (segment) {
    case "all-opted-in":
      label = "All Opted-In Customers";
      matched = optedIn;
      break;
    case "currently-dining":
      label = "Currently Dining Customers";
      matched = optedIn.filter(
        (c) => c.isCurrentlyDining && c.currentBranchId === branchId
      );
      break;
    case "recently-visited":
      label = "Recently Visited Customers";
      matched = optedIn.filter((c) => {
        const bv = c.branchVisits.find((v) => v.branchId === branchId);
        const refDate = bv?.lastVisitAt ?? c.lastVisitAt;
        const daysAgo =
          (Date.now() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24);
        return daysAgo <= 14;
      });
      break;
    case "frequent":
      label = "Frequent Patrons (5+ Branch Visits)";
      matched = optedIn.filter((c) => {
        const bv = c.branchVisits.find((v) => v.branchId === branchId);
        return (bv?.visits ?? 0) >= 5;
      });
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

export interface ManagerDataService {
  getDashboardSnapshot(branchId: string): Promise<ManagerDashboardSnapshot>;
  resetDemoState(): Promise<void>;

  // Branches
  listAuthorizedBranches(): Promise<{
    branches: RestaurantBranch[];
    tableCounts: Record<string, number>;
    waiterCounts: Record<string, number>;
  }>;
  createBranch(input: UpsertBranchInput): Promise<RestaurantBranch>;
  updateBranch(
    branchId: string,
    input: UpsertBranchInput
  ): Promise<RestaurantBranch>;
  updateBranchStatus(
    branchId: string,
    status: BranchStatus
  ): Promise<RestaurantBranch>;

  // Tables
  listTables(
    branchId: string,
    includeArchived?: boolean
  ): Promise<RestaurantTable[]>;
  getTableOverview(branchId: string): Promise<TableOverviewItem[]>;
  createTable(
    branchId: string,
    input: UpsertTableInput
  ): Promise<RestaurantTable>;
  updateTable(
    branchId: string,
    tableId: string,
    input: Omit<UpsertTableInput, "status">
  ): Promise<RestaurantTable>;
  updateTableStatus(
    branchId: string,
    tableId: string,
    status: TableStatus
  ): Promise<RestaurantTable>;
  archiveTable(branchId: string, tableId: string): Promise<RestaurantTable>;
  restoreTable(branchId: string, tableId: string): Promise<RestaurantTable>;

  // Food Menu (branch-aware pricing & availability)
  listFoodItems(
    branchId: string,
    includeArchived?: boolean
  ): Promise<FoodItem[]>;
  createFoodItem(branchId: string, input: UpsertFoodInput): Promise<FoodItem>;
  updateFoodItem(
    branchId: string,
    foodId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem>;
  updateFoodAvailability(
    branchId: string,
    foodId: string,
    availability: FoodAvailability
  ): Promise<FoodItem>;
  archiveFoodItem(branchId: string, foodId: string): Promise<FoodItem>;
  restoreFoodItem(branchId: string, foodId: string): Promise<FoodItem>;

  // Events & Event Menus (branch-scoped)
  listEvents(branchId: string): Promise<RestaurantEvent[]>;
  getEventById(
    branchId: string,
    eventId: string
  ): Promise<{ event: RestaurantEvent; menuItems: EventMenuItem[] } | null>;
  createEvent(
    branchId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent>;
  updateEvent(
    branchId: string,
    eventId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent>;
  updateEventStatus(
    branchId: string,
    eventId: string,
    status: EventStatus
  ): Promise<RestaurantEvent>;
  addEventMenuItem(
    branchId: string,
    eventId: string,
    input: AddEventMenuItemInput
  ): Promise<EventMenuItem>;
  updateEventMenuItem(
    branchId: string,
    eventId: string,
    itemId: string,
    updates: Partial<
      Pick<EventMenuItem, "name" | "pricePaise" | "availability" | "description">
    >
  ): Promise<EventMenuItem>;
  removeEventMenuItem(
    branchId: string,
    eventId: string,
    itemId: string
  ): Promise<void>;

  // Waiter Assignments (branch-scoped)
  listWaitersAndAssignments(branchId: string): Promise<{
    waiters: WaiterStaffProfile[];
    assignments: WaiterAssignment[];
  }>;
  previewAssignmentConflicts(
    branchId: string,
    input: CreateAssignmentInput
  ): Promise<{ dates: string[]; conflicts: AssignmentConflict[] }>;
  createAssignments(
    branchId: string,
    input: CreateAssignmentInput
  ): Promise<WaiterAssignment[]>;
  updateAssignment(
    branchId: string,
    assignmentId: string,
    updates: Partial<Pick<WaiterAssignment, "shiftType" | "zone" | "notes">>
  ): Promise<WaiterAssignment>;
  cancelAssignment(
    branchId: string,
    assignmentId: string
  ): Promise<WaiterAssignment>;

  // Customers & Analytics (branch-scoped visits & orders)
  listCustomersAndDining(branchId: string): Promise<{
    customers: CustomerProfile[];
    orders: ManagerOrder[];
  }>;
  getCustomerById(
    branchId: string,
    customerId: string
  ): Promise<{ customer: CustomerProfile; orders: ManagerOrder[] } | null>;

  // Active Orders & Discounts (branch-scoped)
  listActiveOrders(branchId: string): Promise<ManagerOrder[]>;
  updateOrderStatus(
    branchId: string,
    orderId: string,
    status: ManagerOrderStatus
  ): Promise<ManagerOrder>;
  applyOrderDiscount(
    branchId: string,
    input: ApplyDiscountInput
  ): Promise<ManagerOrder>;

  // WhatsApp Broadcast (branch-scoped)
  listWhatsAppState(branchId: string): Promise<{
    campaigns: WhatsAppCampaign[];
    audiences: WhatsAppAudience[];
    events: RestaurantEvent[];
    sampleCustomerName: string;
    restaurantName: string;
  }>;
  validateWhatsAppPlaceholders(messageContent: string): string[];
  saveWhatsAppCampaign(
    branchId: string,
    input: SaveWhatsAppCampaignInput,
    targetStatus: "Draft" | "Scheduled"
  ): Promise<WhatsAppCampaign>;
  simulateSendCampaign(
    branchId: string,
    campaignId: string
  ): Promise<WhatsAppCampaign>;
}

class MockManagerService implements ManagerDataService {
  async getDashboardSnapshot(
    branchId: string
  ): Promise<ManagerDashboardSnapshot> {
    const state = getSharedStoreState();
    const branch = assertAuthorizedBranch(state, branchId);

    const branchFood = state.foodItems
      .filter((f) => !f.isArchived)
      .map((f) => resolveBranchFoodItem(state, branchId, f));

    const availableFoodItems = branchFood.filter(
      (f) => f.availability === "available"
    ).length;

    const branchOrders = state.orders.filter((o) => o.branchId === branchId);
    const activeOrdersList = branchOrders.filter((o) => o.status !== "Served");
    const todaySalesPaise = branchOrders.reduce(
      (sum, o) => sum + o.totalPaise,
      0
    );

    const branchWaiters = state.waiters.filter((w) => w.branchId === branchId);
    const activeWaitersCount = branchWaiters.filter(
      (w) => w.availabilityStatus === "Available"
    ).length;

    const branchEvents = state.events
      .filter((e) => e.branchId === branchId)
      .map((ev) => ({
        ...ev,
        status: resolveEffectiveEventStatus(ev),
      }));

    const ongoingEventsCount = branchEvents.filter(
      (e) => e.status === "Active"
    ).length;

    const branchTables = state.tables.filter(
      (t) => t.branchId === branchId && !t.isArchived
    );
    const availableTablesCount = branchTables.filter(
      (t) => t.status === "available"
    ).length;

    const diningSessions = branchOrders
      .filter((o) => o.diningSessionActive)
      .map((order) => {
        const customer =
          state.customers.find((c) => c.id === order.customerId) ??
          state.customers[0];
        return {
          sessionId: `sess_${order.id}`,
          branchId,
          customer,
          order,
          tableNumber: order.tableNumber,
          waiterName: order.waiterName,
          startedAt: order.createdAt,
        };
      });

    const trendingItems = [...branchFood]
      .sort((a, b) => b.ordersToday - a.ordersToday)
      .slice(0, 5);

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayAssignments = state.assignments.filter(
      (a) =>
        a.branchId === branchId &&
        a.status === "Active" &&
        (a.date === todayStr || a.date === "2026-11-28")
    );

    const branchCustomersCount = state.customers.filter(
      (c) =>
        c.currentBranchId === branchId ||
        c.branchVisits.some((bv) => bv.branchId === branchId)
    ).length;

    return {
      restaurant: {
        ...state.restaurant,
        branch: branch.name,
      },
      branch,
      manager: {
        ...state.manager,
        branch: branch.name,
      },
      stats: {
        totalCustomersToday: Math.max(
          diningSessions.length,
          branchCustomersCount
        ),
        activeOrders: activeOrdersList.length,
        availableFoodItems,
        currentlyActiveWaiters: activeWaitersCount,
        ongoingEvents: ongoingEventsCount,
        totalSalesTodayPaise: todaySalesPaise,
        availableTablesCount,
        totalTablesCount: branchTables.length,
      },
      diningSessions,
      recentOrders: branchOrders,
      trendingItems,
      upcomingAndActiveEvents: branchEvents.filter(
        (e) => e.status === "Active" || e.status === "Scheduled"
      ),
      waiters: branchWaiters,
      todayAssignments,
      recentActivities: state.activities.filter(
        (a) => a.branchId === branchId
      ),
      notifications: state.notifications.filter(
        (n) => n.branchId === branchId
      ),
    };
  }

  async resetDemoState(): Promise<void> {
    resetSharedStoreState();
  }

  async listAuthorizedBranches(): Promise<{
    branches: RestaurantBranch[];
    tableCounts: Record<string, number>;
    waiterCounts: Record<string, number>;
  }> {
    const state = getSharedStoreState();
    const authorized = state.branches.filter((b) =>
      state.manager.authorizedBranchIds.includes(b.id)
    );

    const tableCounts: Record<string, number> = {};
    const waiterCounts: Record<string, number> = {};

    authorized.forEach((b) => {
      tableCounts[b.id] = state.tables.filter(
        (t) => t.branchId === b.id && !t.isArchived
      ).length;
      waiterCounts[b.id] = state.waiters.filter(
        (w) => w.branchId === b.id && w.availabilityStatus === "Available"
      ).length;
    });

    return {
      branches: authorized,
      tableCounts,
      waiterCounts,
    };
  }

  async createBranch(input: UpsertBranchInput): Promise<RestaurantBranch> {
    if (!input.name.trim() || !input.code.trim() || !input.address.trim()) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Branch name, code, and address are required."
      );
    }

    const state = getSharedStoreState();
    const duplicateCode = state.branches.some(
      (b) => b.code.toLowerCase() === input.code.trim().toLowerCase()
    );
    if (duplicateCode) {
      throw new ManagerDomainError(
        "DUPLICATE_CODE",
        "A branch with this branch code already exists."
      );
    }

    const branchId = `br_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const created: RestaurantBranch = {
      id: branchId,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      address: input.address.trim(),
      contactNumber: input.contactNumber?.trim() || undefined,
      managerId: state.manager.id,
      status: input.status,
      isDefault: false,
    };

    // Seed starter tables for the newly created branch so Table Management works immediately
    const starterTables: RestaurantTable[] = [1, 2, 3, 4].map((num) => ({
      id: `tbl_${branchId}_${num}`,
      branchId,
      tableNumber: `T-0${num}`,
      capacity: num % 2 === 0 ? 4 : 2,
      type: "indoor",
      floorSection: "Main Hall",
      status: "available",
      isArchived: false,
    }));

    updateSharedStoreState((s) => ({
      ...s,
      branches: [...s.branches, created],
      tables: [...s.tables, ...starterTables],
      manager: {
        ...s.manager,
        authorizedBranchIds: [...s.manager.authorizedBranchIds, branchId],
      },
      activities: appendActivity(
        s.activities,
        branchId,
        "Branch Added",
        `Created branch ${created.name} (${created.code}).`,
        "branch"
      ),
    }));

    return created;
  }

  async updateBranch(
    branchId: string,
    input: UpsertBranchInput
  ): Promise<RestaurantBranch> {
    const state = getSharedStoreState();
    const existing = assertAuthorizedBranch(state, branchId);
    if (!input.name.trim() || !input.code.trim() || !input.address.trim()) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Branch name, code, and address are required."
      );
    }

    const updated: RestaurantBranch = {
      ...existing,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      address: input.address.trim(),
      contactNumber: input.contactNumber?.trim() || undefined,
      status: input.status,
    };

    updateSharedStoreState((s) => ({
      ...s,
      branches: s.branches.map((b) => (b.id === branchId ? updated : b)),
      activities: appendActivity(
        s.activities,
        branchId,
        "Branch Updated",
        `Updated details for ${updated.name}.`,
        "branch"
      ),
    }));

    return updated;
  }

  async updateBranchStatus(
    branchId: string,
    status: BranchStatus
  ): Promise<RestaurantBranch> {
    const state = getSharedStoreState();
    const existing = assertAuthorizedBranch(state, branchId);

    if (existing.isDefault && status !== "active") {
      throw new ManagerDomainError(
        "DEFAULT_BRANCH",
        "The default primary branch cannot be deactivated."
      );
    }

    const updated: RestaurantBranch = { ...existing, status };
    updateSharedStoreState((s) => ({
      ...s,
      branches: s.branches.map((b) => (b.id === branchId ? updated : b)),
      activities: appendActivity(
        s.activities,
        branchId,
        "Branch Status Changed",
        `${updated.name} marked ${status.replace("_", " ")}.`,
        "branch"
      ),
    }));

    return updated;
  }

  async listTables(
    branchId: string,
    includeArchived = false
  ): Promise<RestaurantTable[]> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    return state.tables.filter(
      (t) =>
        t.branchId === branchId && (includeArchived ? true : !t.isArchived)
    );
  }

  async getTableOverview(branchId: string): Promise<TableOverviewItem[]> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const tables = state.tables.filter(
      (t) => t.branchId === branchId && !t.isArchived
    );

    return tables.map((table) => {
      const activeOrder = table.activeOrderId
        ? state.orders.find(
            (o) => o.id === table.activeOrderId && o.branchId === branchId
          )
        : state.orders.find(
            (o) =>
              o.branchId === branchId &&
              o.tableId === table.id &&
              o.diningSessionActive
          );

      const customer = activeOrder
        ? state.customers.find((c) => c.id === activeOrder.customerId)
        : undefined;

      const durationMinutes = activeOrder
        ? Math.max(
            4,
            Math.round(
              (Date.now() - new Date(activeOrder.createdAt).getTime()) / 60_000
            )
          )
        : undefined;

      return {
        table,
        activeOrder,
        customer,
        durationMinutes:
          durationMinutes !== undefined && durationMinutes < 600
            ? durationMinutes
            : activeOrder
              ? 24
              : undefined,
      };
    });
  }

  async createTable(
    branchId: string,
    input: UpsertTableInput
  ): Promise<RestaurantTable> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const normalizedNum = input.tableNumber.trim().toUpperCase();
    if (!normalizedNum) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Table number or name is mandatory."
      );
    }
    if (!Number.isFinite(input.capacity) || input.capacity <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Seating capacity must be greater than zero."
      );
    }

    const duplicate = state.tables.some(
      (t) =>
        t.branchId === branchId &&
        !t.isArchived &&
        t.tableNumber.trim().toUpperCase() === normalizedNum
    );
    if (duplicate) {
      throw new ManagerDomainError(
        "DUPLICATE_TABLE",
        `Table "${normalizedNum}" already exists in this branch.`
      );
    }

    const created: RestaurantTable = {
      id: `tbl_${branchId}_${Date.now()}`,
      branchId,
      tableNumber: normalizedNum,
      capacity: Math.round(input.capacity),
      type: input.type,
      floorSection: input.floorSection?.trim() || "Main Hall",
      description: input.description?.trim() || undefined,
      status: input.status === "occupied" ? "available" : input.status,
      isArchived: false,
    };

    updateSharedStoreState((s) => ({
      ...s,
      tables: [...s.tables, created],
      activities: appendActivity(
        s.activities,
        branchId,
        "Table Added",
        `Added table ${created.tableNumber} (${created.capacity} seats, ${created.type}).`,
        "table"
      ),
    }));

    return created;
  }

  async updateTable(
    branchId: string,
    tableId: string,
    input: Omit<UpsertTableInput, "status">
  ): Promise<RestaurantTable> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const existing = state.tables.find(
      (t) => t.id === tableId && t.branchId === branchId
    );
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Table not found.");
    }

    const normalizedNum = input.tableNumber.trim().toUpperCase();
    if (!normalizedNum) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Table number or name is mandatory."
      );
    }
    if (!Number.isFinite(input.capacity) || input.capacity <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Seating capacity must be greater than zero."
      );
    }

    const duplicate = state.tables.some(
      (t) =>
        t.id !== tableId &&
        t.branchId === branchId &&
        !t.isArchived &&
        t.tableNumber.trim().toUpperCase() === normalizedNum
    );
    if (duplicate) {
      throw new ManagerDomainError(
        "DUPLICATE_TABLE",
        `Table "${normalizedNum}" already exists in this branch.`
      );
    }

    const updated: RestaurantTable = {
      ...existing,
      tableNumber: normalizedNum,
      capacity: Math.round(input.capacity),
      type: input.type,
      floorSection: input.floorSection?.trim() || existing.floorSection,
      description: input.description?.trim() || undefined,
    };

    updateSharedStoreState((s) => ({
      ...s,
      tables: s.tables.map((t) => (t.id === tableId ? updated : t)),
      activities: appendActivity(
        s.activities,
        branchId,
        "Table Updated",
        `Updated table ${updated.tableNumber}.`,
        "table"
      ),
    }));

    return updated;
  }

  async updateTableStatus(
    branchId: string,
    tableId: string,
    nextStatus: TableStatus
  ): Promise<RestaurantTable> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const existing = state.tables.find(
      (t) => t.id === tableId && t.branchId === branchId
    );
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Table not found.");
    }

    const hasActiveOrder = Boolean(
      existing.activeOrderId &&
        state.orders.some(
          (o) => o.id === existing.activeOrderId && o.diningSessionActive
        )
    );

    if (hasActiveOrder && nextStatus === "available") {
      throw new ManagerDomainError(
        "ACTIVE_SESSION",
        "Close the active dining session (transition to Cleaning) before marking this table Available."
      );
    }

    const updated: RestaurantTable = {
      ...existing,
      status: nextStatus,
      activeOrderId:
        nextStatus === "available" || nextStatus === "cleaning"
          ? undefined
          : existing.activeOrderId,
    };

    updateSharedStoreState((s) => ({
      ...s,
      tables: s.tables.map((t) => (t.id === tableId ? updated : t)),
      activities: appendActivity(
        s.activities,
        branchId,
        "Table Status Updated",
        `Table ${updated.tableNumber} marked ${nextStatus.replaceAll("_", " ")}.`,
        "table"
      ),
    }));

    return updated;
  }

  async archiveTable(
    branchId: string,
    tableId: string
  ): Promise<RestaurantTable> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const existing = state.tables.find(
      (t) => t.id === tableId && t.branchId === branchId
    );
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Table not found.");
    }

    if (existing.status === "occupied" || existing.activeOrderId) {
      throw new ManagerDomainError(
        "TABLE_OCCUPIED",
        `Table ${existing.tableNumber} is currently occupied or linked to an active order and cannot be removed.`
      );
    }

    if (existing.status === "reserved") {
      throw new ManagerDomainError(
        "TABLE_RESERVED",
        `Table ${existing.tableNumber} is reserved. Cancel or release the reservation before archiving.`
      );
    }

    const archived: RestaurantTable = {
      ...existing,
      isArchived: true,
      status: "out_of_service",
    };

    updateSharedStoreState((s) => ({
      ...s,
      tables: s.tables.map((t) => (t.id === tableId ? archived : t)),
      activities: appendActivity(
        s.activities,
        branchId,
        "Table Archived",
        `Archived table ${archived.tableNumber} while preserving historical order records.`,
        "table"
      ),
    }));

    return archived;
  }

  async restoreTable(
    branchId: string,
    tableId: string
  ): Promise<RestaurantTable> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const existing = state.tables.find(
      (t) => t.id === tableId && t.branchId === branchId
    );
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Table not found.");
    }

    const restored: RestaurantTable = {
      ...existing,
      isArchived: false,
      status: "available",
    };

    updateSharedStoreState((s) => ({
      ...s,
      tables: s.tables.map((t) => (t.id === tableId ? restored : t)),
    }));

    return restored;
  }

  async listFoodItems(
    branchId: string,
    includeArchived = false
  ): Promise<FoodItem[]> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    return state.foodItems
      .filter((item) => (includeArchived ? true : !item.isArchived))
      .map((item) => resolveBranchFoodItem(state, branchId, item));
  }

  async createFoodItem(
    branchId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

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

    updateSharedStoreState((s) => ({
      ...s,
      foodItems: [created, ...s.foodItems],
      branchFoodOverrides: [
        ...s.branchFoodOverrides,
        {
          branchId,
          foodItemId: created.id,
          pricePaise: created.pricePaise,
          availability: created.availability,
        },
      ],
      activities: appendActivity(
        s.activities,
        branchId,
        "Menu Item Added",
        `Added ${created.name} (${created.category}) to menu.`,
        "menu"
      ),
    }));

    return created;
  }

  async updateFoodItem(
    branchId: string,
    foodId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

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

    const existing = state.foodItems.find((i) => i.id === foodId);
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }

    const updatedItem: FoodItem = {
      ...existing,
      name: input.name.trim(),
      description: input.description.trim(),
      category: input.category,
      image: input.image?.trim() || existing.image,
      dietary: input.dietary,
      ingredients: input.ingredients.filter(Boolean),
      prepTimeMinutes: Math.max(1, Math.round(input.prepTimeMinutes || 12)),
      spiceLevel: input.spiceLevel,
      customizationOptions: input.customizationOptions.filter(Boolean),
      isDessert: input.category === "Desserts",
      updatedAt: new Date().toISOString(),
    };

    const nextOverride = {
      branchId,
      foodItemId: foodId,
      pricePaise: Math.round(input.pricePaise),
      availability: input.availability,
    };

    updateSharedStoreState((s) => {
      const hasOverride = s.branchFoodOverrides.some(
        (o) => o.branchId === branchId && o.foodItemId === foodId
      );
      return {
        ...s,
        foodItems: s.foodItems.map((item) =>
          item.id === foodId ? updatedItem : item
        ),
        branchFoodOverrides: hasOverride
          ? s.branchFoodOverrides.map((o) =>
              o.branchId === branchId && o.foodItemId === foodId
                ? nextOverride
                : o
            )
          : [...s.branchFoodOverrides, nextOverride],
        activities: appendActivity(
          s.activities,
          branchId,
          "Menu Item Updated",
          `Updated ${updatedItem.name} for this branch.`,
          "menu"
        ),
      };
    });

    return {
      ...updatedItem,
      pricePaise: nextOverride.pricePaise,
      availability: nextOverride.availability,
    };
  }

  async updateFoodAvailability(
    branchId: string,
    foodId: string,
    availability: FoodAvailability
  ): Promise<FoodItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const base = state.foodItems.find((f) => f.id === foodId);
    if (!base) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }
    const resolved = resolveBranchFoodItem(state, branchId, base);
    const nextOverride = {
      branchId,
      foodItemId: foodId,
      pricePaise: resolved.pricePaise,
      availability,
    };

    updateSharedStoreState((s) => {
      const hasOverride = s.branchFoodOverrides.some(
        (o) => o.branchId === branchId && o.foodItemId === foodId
      );
      return {
        ...s,
        branchFoodOverrides: hasOverride
          ? s.branchFoodOverrides.map((o) =>
              o.branchId === branchId && o.foodItemId === foodId
                ? nextOverride
                : o
            )
          : [...s.branchFoodOverrides, nextOverride],
        activities: appendActivity(
          s.activities,
          branchId,
          "Availability Updated",
          `Marked ${base.name} as ${availability}.`,
          "menu"
        ),
      };
    });

    return {
      ...resolved,
      availability,
    };
  }

  async archiveFoodItem(branchId: string, foodId: string): Promise<FoodItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const existing = state.foodItems.find((f) => f.id === foodId);
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }

    const archived: FoodItem = {
      ...existing,
      isArchived: true,
      availability: "unavailable",
      updatedAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      foodItems: s.foodItems.map((item) =>
        item.id === foodId ? archived : item
      ),
      activities: appendActivity(
        s.activities,
        branchId,
        "Menu Item Archived",
        `Archived ${archived.name} while preserving historical order records.`,
        "menu"
      ),
    }));

    return archived;
  }

  async restoreFoodItem(branchId: string, foodId: string): Promise<FoodItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const existing = state.foodItems.find((f) => f.id === foodId);
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Food item not found.");
    }

    const restored: FoodItem = {
      ...existing,
      isArchived: false,
      availability: "available",
      updatedAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      foodItems: s.foodItems.map((item) =>
        item.id === foodId ? restored : item
      ),
    }));

    return restored;
  }

  async listEvents(branchId: string): Promise<RestaurantEvent[]> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    return state.events
      .filter((ev) => ev.branchId === branchId)
      .map((ev) => ({
        ...ev,
        status: resolveEffectiveEventStatus(ev),
      }));
  }

  async getEventById(
    branchId: string,
    eventId: string
  ): Promise<{ event: RestaurantEvent; menuItems: EventMenuItem[] } | null> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    const raw = state.events.find(
      (e) => e.id === eventId && e.branchId === branchId
    );
    if (!raw) return null;

    return {
      event: {
        ...raw,
        status: resolveEffectiveEventStatus(raw),
      },
      menuItems: state.eventMenuItems.filter(
        (item) => item.eventId === eventId
      ),
    };
  }

  async createEvent(
    branchId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent> {
    const state = getSharedStoreState();
    const branch = assertAuthorizedBranch(state, branchId);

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
      branchId,
      name: input.name.trim(),
      description: input.description.trim(),
      bannerImage: input.bannerImage?.trim() || "/images/dining-experience.jpg",
      eventType: input.eventType,
      startDate: input.startDate,
      endDate: input.endDate,
      startTime: input.startTime,
      endTime: input.endTime,
      branch: branch.name,
      status: input.status,
      expectedPopularity: Math.min(100, Math.max(10, input.expectedPopularity)),
      actualPopularity: input.status === "Active" ? 80 : 0,
      createdAt: new Date().toISOString(),
    };

    updateSharedStoreState((s) => ({
      ...s,
      events: [created, ...s.events],
      activities: appendActivity(
        s.activities,
        branchId,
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
    branchId: string,
    eventId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent> {
    const state = getSharedStoreState();
    const branch = assertAuthorizedBranch(state, branchId);

    if (input.endDate < input.startDate) {
      throw new ManagerDomainError(
        "VALIDATION",
        "End date must not be earlier than start date."
      );
    }

    const existing = state.events.find(
      (ev) => ev.id === eventId && ev.branchId === branchId
    );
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
      branch: branch.name,
      status: input.status,
      expectedPopularity: input.expectedPopularity,
    };

    updateSharedStoreState((s) => ({
      ...s,
      events: s.events.map((ev) => (ev.id === eventId ? updated : ev)),
    }));

    return {
      ...updated,
      status: resolveEffectiveEventStatus(updated),
    };
  }

  async updateEventStatus(
    branchId: string,
    eventId: string,
    nextStatus: EventStatus
  ): Promise<RestaurantEvent> {
    const currentState = getSharedStoreState();
    assertAuthorizedBranch(currentState, branchId);
    const existing = currentState.events.find(
      (e) => e.id === eventId && e.branchId === branchId
    );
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
        branchId,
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
    branchId: string,
    eventId: string,
    input: AddEventMenuItemInput
  ): Promise<EventMenuItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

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

    updateSharedStoreState((s) => ({
      ...s,
      eventMenuItems: [created, ...s.eventMenuItems],
      activities: appendActivity(
        s.activities,
        branchId,
        "Event Menu Updated",
        `Added ${created.name} to event menu.`,
        "event"
      ),
    }));

    return created;
  }

  async updateEventMenuItem(
    branchId: string,
    eventId: string,
    itemId: string,
    updates: Partial<
      Pick<EventMenuItem, "name" | "pricePaise" | "availability" | "description">
    >
  ): Promise<EventMenuItem> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    if (updates.pricePaise !== undefined && updates.pricePaise <= 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "Event item price must be greater than zero."
      );
    }

    const existing = state.eventMenuItems.find(
      (item) => item.eventId === eventId && item.id === itemId
    );
    if (!existing) {
      throw new ManagerDomainError("NOT_FOUND", "Event menu item not found.");
    }

    const updatedItem: EventMenuItem = { ...existing, ...updates };
    updateSharedStoreState((s) => ({
      ...s,
      eventMenuItems: s.eventMenuItems.map((item) =>
        item.eventId === eventId && item.id === itemId ? updatedItem : item
      ),
    }));

    return updatedItem;
  }

  async removeEventMenuItem(
    branchId: string,
    eventId: string,
    itemId: string
  ): Promise<void> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    updateSharedStoreState((s) => ({
      ...s,
      eventMenuItems: s.eventMenuItems.filter(
        (item) => !(item.eventId === eventId && item.id === itemId)
      ),
    }));
  }

  async listWaitersAndAssignments(branchId: string): Promise<{
    waiters: WaiterStaffProfile[];
    assignments: WaiterAssignment[];
  }> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    return {
      waiters: state.waiters.filter((w) => w.branchId === branchId),
      assignments: state.assignments.filter((a) => a.branchId === branchId),
    };
  }

  async previewAssignmentConflicts(
    branchId: string,
    input: CreateAssignmentInput
  ): Promise<{ dates: string[]; conflicts: AssignmentConflict[] }> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const waiter = state.waiters.find(
      (w) => w.id === input.waiterId && w.branchId === branchId
    );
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
            reason: "Selected waiter does not belong to this branch.",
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
      (a) =>
        a.branchId === branchId &&
        a.waiterId === waiter.id &&
        a.status === "Active"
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
    branchId: string,
    input: CreateAssignmentInput
  ): Promise<WaiterAssignment[]> {
    const { dates, conflicts } = await this.previewAssignmentConflicts(
      branchId,
      input
    );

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
      id: `asg_${branchId}_${date}_${Math.random().toString(36).slice(2, 7)}`,
      branchId,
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
          branchId,
          "Waiter Shift Assigned",
          `Assigned ${waiter?.name ?? "Waiter"} to ${createdRecords.length} ${input.shiftType} shift(s).`,
          "assignment"
        ),
      };
    });

    return createdRecords;
  }

  async updateAssignment(
    branchId: string,
    assignmentId: string,
    updates: Partial<Pick<WaiterAssignment, "shiftType" | "zone" | "notes">>
  ): Promise<WaiterAssignment> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const target = state.assignments.find(
      (a) => a.id === assignmentId && a.branchId === branchId
    );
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
        a.branchId === branchId &&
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

  async cancelAssignment(
    branchId: string,
    assignmentId: string
  ): Promise<WaiterAssignment> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const target = state.assignments.find(
      (a) => a.id === assignmentId && a.branchId === branchId
    );
    if (!target) {
      throw new ManagerDomainError("NOT_FOUND", "Assignment not found.");
    }

    const cancelled: WaiterAssignment = { ...target, status: "Cancelled" };
    updateSharedStoreState((s) => ({
      ...s,
      assignments: s.assignments.map((a) =>
        a.id === assignmentId ? cancelled : a
      ),
      activities: appendActivity(
        s.activities,
        branchId,
        "Assignment Cancelled",
        `Cancelled ${cancelled.shiftType} shift on ${cancelled.date}.`,
        "assignment"
      ),
    }));

    return cancelled;
  }

  async listCustomersAndDining(branchId: string): Promise<{
    customers: CustomerProfile[];
    orders: ManagerOrder[];
  }> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const branchOrders = state.orders.filter((o) => o.branchId === branchId);
    const branchCustomers = state.customers
      .filter(
        (c) =>
          c.currentBranchId === branchId ||
          c.branchVisits.some((bv) => bv.branchId === branchId)
      )
      .map((c) => {
        const bv = c.branchVisits.find((v) => v.branchId === branchId);
        const hasDiningOrderHere = branchOrders.some(
          (o) => o.customerId === c.id && o.diningSessionActive
        );
        return {
          ...c,
          isCurrentlyDining: hasDiningOrderHere,
          totalVisits: bv?.visits ?? c.totalVisits,
          totalOrders: bv?.ordersCount ?? c.totalOrders,
          totalSpendingPaise: bv?.totalSpendingPaise ?? c.totalSpendingPaise,
          lastVisitAt: bv?.lastVisitAt ?? c.lastVisitAt,
        };
      });

    return {
      customers: branchCustomers,
      orders: branchOrders,
    };
  }

  async getCustomerById(
    branchId: string,
    customerId: string
  ): Promise<{ customer: CustomerProfile; orders: ManagerOrder[] } | null> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const customer = state.customers.find((c) => c.id === customerId);
    if (!customer) return null;

    const bv = customer.branchVisits.find((v) => v.branchId === branchId);
    const branchOrders = state.orders.filter(
      (o) => o.branchId === branchId && o.customerId === customerId
    );

    const branchScopedCustomer: CustomerProfile = bv
      ? {
          ...customer,
          isCurrentlyDining: branchOrders.some((o) => o.diningSessionActive),
          totalVisits: bv.visits,
          totalOrders: bv.ordersCount,
          totalSpendingPaise: bv.totalSpendingPaise,
          averageOrderValuePaise:
            bv.ordersCount > 0
              ? Math.round(bv.totalSpendingPaise / bv.ordersCount)
              : customer.averageOrderValuePaise,
          lastVisitAt: bv.lastVisitAt,
        }
      : {
          ...customer,
          isCurrentlyDining: branchOrders.some((o) => o.diningSessionActive),
          totalVisits: branchOrders.length,
          totalOrders: branchOrders.length,
          totalSpendingPaise: branchOrders.reduce(
            (sum, o) => sum + o.totalPaise,
            0
          ),
        };

    return {
      customer: branchScopedCustomer,
      orders: branchOrders,
    };
  }

  async listActiveOrders(branchId: string): Promise<ManagerOrder[]> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    return state.orders.filter((o) => o.branchId === branchId);
  }

  async updateOrderStatus(
    branchId: string,
    orderId: string,
    status: ManagerOrderStatus
  ): Promise<ManagerOrder> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const target = state.orders.find(
      (o) => o.id === orderId && o.branchId === branchId
    );
    if (!target) {
      throw new ManagerDomainError("NOT_FOUND", "Order not found.");
    }

    const updated: ManagerOrder = { ...target, status };
    updateSharedStoreState((s) => ({
      ...s,
      orders: s.orders.map((order) => (order.id === orderId ? updated : order)),
      activities: appendActivity(
        s.activities,
        branchId,
        "Order Status Updated",
        `Order #${orderId} marked ${status}.`,
        "discount"
      ),
    }));

    return updated;
  }

  async applyOrderDiscount(
    branchId: string,
    input: ApplyDiscountInput
  ): Promise<ManagerOrder> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

    const target = state.orders.find(
      (o) => o.id === input.orderId && o.branchId === branchId
    );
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
        branchId,
        "Order Discount Applied",
        `Applied ${input.type === "percentage" ? `${input.value}%` : `₹${(discountAmountPaise / 100).toFixed(0)}`} discount on #${target.id} (${input.reason.trim()}).`,
        "discount"
      ),
    }));

    return updatedOrder;
  }

  async listWhatsAppState(branchId: string): Promise<{
    campaigns: WhatsAppCampaign[];
    audiences: WhatsAppAudience[];
    events: RestaurantEvent[];
    sampleCustomerName: string;
    restaurantName: string;
  }> {
    const state = getSharedStoreState();
    const branch = assertAuthorizedBranch(state, branchId);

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
      buildAudienceStats(state.customers, branchId, seg)
    );
    const sampleOptedIn =
      audiences[0]?.sampleRecipientNames[0] ?? "Valued Guest";

    return {
      campaigns: state.whatsappCampaigns.filter((c) => c.branchId === branchId),
      audiences,
      events: state.events
        .filter((e) => e.branchId === branchId)
        .map((e) => ({
          ...e,
          status: resolveEffectiveEventStatus(e),
        })),
      sampleCustomerName: sampleOptedIn,
      restaurantName: `${state.restaurant.name} (${branch.name})`,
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
    branchId: string,
    input: SaveWhatsAppCampaignInput,
    targetStatus: "Draft" | "Scheduled"
  ): Promise<WhatsAppCampaign> {
    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);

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

    const audience = buildAudienceStats(
      state.customers,
      branchId,
      input.audienceSegment
    );
    if (audience.eligibleCount === 0) {
      throw new ManagerDomainError(
        "VALIDATION",
        "No opted-in customers match this audience segment at this branch."
      );
    }

    const now = new Date().toISOString();
    const campaign: WhatsAppCampaign = {
      id: input.id || `cmp_${Date.now()}`,
      branchId,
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
          branchId,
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

  async simulateSendCampaign(
    branchId: string,
    campaignId: string
  ): Promise<WhatsAppCampaign> {
    await new Promise((resolve) => setTimeout(resolve, 650));

    const state = getSharedStoreState();
    assertAuthorizedBranch(state, branchId);
    const target = state.whatsappCampaigns.find(
      (c) => c.id === campaignId && c.branchId === branchId
    );
    if (!target) {
      throw new ManagerDomainError("NOT_FOUND", "Campaign not found.");
    }

    const audience = buildAudienceStats(
      state.customers,
      branchId,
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
        branchId,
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
  async getDashboardSnapshot(
    branchId: string
  ): Promise<ManagerDashboardSnapshot> {
    const res = await apiClient.get<ManagerDashboardSnapshot>(
      API_ENDPOINTS.manager.dashboard,
      { params: { branchId } }
    );
    return res.data;
  }

  async resetDemoState(): Promise<void> {
    return Promise.resolve();
  }

  async listAuthorizedBranches(): Promise<{
    branches: RestaurantBranch[];
    tableCounts: Record<string, number>;
    waiterCounts: Record<string, number>;
  }> {
    const res = await apiClient.get<{
      branches: RestaurantBranch[];
      tableCounts: Record<string, number>;
      waiterCounts: Record<string, number>;
    }>(API_ENDPOINTS.manager.branches.list);
    return res.data;
  }

  async createBranch(input: UpsertBranchInput): Promise<RestaurantBranch> {
    const res = await apiClient.post<RestaurantBranch>(
      API_ENDPOINTS.manager.branches.create,
      input
    );
    return res.data;
  }

  async updateBranch(
    branchId: string,
    input: UpsertBranchInput
  ): Promise<RestaurantBranch> {
    const res = await apiClient.put<RestaurantBranch>(
      API_ENDPOINTS.manager.branches.update(branchId),
      input
    );
    return res.data;
  }

  async updateBranchStatus(
    branchId: string,
    status: BranchStatus
  ): Promise<RestaurantBranch> {
    const res = await apiClient.patch<RestaurantBranch>(
      API_ENDPOINTS.manager.branches.status(branchId),
      { status }
    );
    return res.data;
  }

  async listTables(branchId: string): Promise<RestaurantTable[]> {
    const res = await apiClient.get<RestaurantTable[]>(
      API_ENDPOINTS.manager.tables.list(branchId)
    );
    return res.data;
  }

  async getTableOverview(branchId: string): Promise<TableOverviewItem[]> {
    const res = await apiClient.get<TableOverviewItem[]>(
      API_ENDPOINTS.manager.tables.overview(branchId)
    );
    return res.data;
  }

  async createTable(
    branchId: string,
    input: UpsertTableInput
  ): Promise<RestaurantTable> {
    const res = await apiClient.post<RestaurantTable>(
      API_ENDPOINTS.manager.tables.create,
      { ...input, branchId }
    );
    return res.data;
  }

  async updateTable(
    branchId: string,
    tableId: string,
    input: Omit<UpsertTableInput, "status">
  ): Promise<RestaurantTable> {
    const res = await apiClient.put<RestaurantTable>(
      API_ENDPOINTS.manager.tables.update(tableId),
      { ...input, branchId }
    );
    return res.data;
  }

  async updateTableStatus(
    branchId: string,
    tableId: string,
    status: TableStatus
  ): Promise<RestaurantTable> {
    const res = await apiClient.patch<RestaurantTable>(
      API_ENDPOINTS.manager.tables.status(tableId),
      { status, branchId }
    );
    return res.data;
  }

  async archiveTable(
    branchId: string,
    tableId: string
  ): Promise<RestaurantTable> {
    const res = await apiClient.delete<RestaurantTable>(
      API_ENDPOINTS.manager.tables.archive(tableId),
      { params: { branchId } }
    );
    return res.data;
  }

  async restoreTable(
    branchId: string,
    tableId: string
  ): Promise<RestaurantTable> {
    const res = await apiClient.patch<RestaurantTable>(
      API_ENDPOINTS.manager.tables.status(tableId),
      { status: "available", branchId }
    );
    return res.data;
  }

  async listFoodItems(branchId: string): Promise<FoodItem[]> {
    const res = await apiClient.get<FoodItem[]>(
      API_ENDPOINTS.manager.food.list,
      { params: { branchId } }
    );
    return res.data;
  }

  async createFoodItem(
    branchId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem> {
    const res = await apiClient.post<FoodItem>(
      API_ENDPOINTS.manager.food.create,
      { ...input, branchId }
    );
    return res.data;
  }

  async updateFoodItem(
    branchId: string,
    foodId: string,
    input: UpsertFoodInput
  ): Promise<FoodItem> {
    const res = await apiClient.put<FoodItem>(
      API_ENDPOINTS.manager.food.update(foodId),
      { ...input, branchId }
    );
    return res.data;
  }

  async updateFoodAvailability(
    branchId: string,
    foodId: string,
    availability: FoodAvailability
  ): Promise<FoodItem> {
    const res = await apiClient.patch<FoodItem>(
      API_ENDPOINTS.manager.food.availability(foodId),
      { availability, branchId }
    );
    return res.data;
  }

  async archiveFoodItem(branchId: string, foodId: string): Promise<FoodItem> {
    const res = await apiClient.delete<FoodItem>(
      API_ENDPOINTS.manager.food.archive(foodId),
      { params: { branchId } }
    );
    return res.data;
  }

  async restoreFoodItem(branchId: string, foodId: string): Promise<FoodItem> {
    const res = await apiClient.patch<FoodItem>(
      API_ENDPOINTS.manager.food.availability(foodId),
      { availability: "available", branchId }
    );
    return res.data;
  }

  async listEvents(branchId: string): Promise<RestaurantEvent[]> {
    const res = await apiClient.get<RestaurantEvent[]>(
      API_ENDPOINTS.manager.events.list,
      { params: { branchId } }
    );
    return res.data;
  }

  async getEventById(
    branchId: string,
    eventId: string
  ): Promise<{ event: RestaurantEvent; menuItems: EventMenuItem[] } | null> {
    const [evRes, menuRes] = await Promise.all([
      apiClient.get<RestaurantEvent>(
        API_ENDPOINTS.manager.events.detail(eventId),
        { params: { branchId } }
      ),
      apiClient.get<EventMenuItem[]>(
        API_ENDPOINTS.manager.events.menuList(eventId),
        { params: { branchId } }
      ),
    ]);
    return { event: evRes.data, menuItems: menuRes.data };
  }

  async createEvent(
    branchId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent> {
    const res = await apiClient.post<RestaurantEvent>(
      API_ENDPOINTS.manager.events.create,
      { ...input, branchId }
    );
    return res.data;
  }

  async updateEvent(
    branchId: string,
    eventId: string,
    input: UpsertEventInput
  ): Promise<RestaurantEvent> {
    const res = await apiClient.put<RestaurantEvent>(
      API_ENDPOINTS.manager.events.update(eventId),
      { ...input, branchId }
    );
    return res.data;
  }

  async updateEventStatus(
    branchId: string,
    eventId: string,
    status: EventStatus
  ): Promise<RestaurantEvent> {
    const res = await apiClient.patch<RestaurantEvent>(
      API_ENDPOINTS.manager.events.status(eventId),
      { status, branchId }
    );
    return res.data;
  }

  async addEventMenuItem(
    branchId: string,
    eventId: string,
    input: AddEventMenuItemInput
  ): Promise<EventMenuItem> {
    const res = await apiClient.post<EventMenuItem>(
      API_ENDPOINTS.manager.events.menuAdd(eventId),
      { ...input, branchId }
    );
    return res.data;
  }

  async updateEventMenuItem(
    branchId: string,
    eventId: string,
    itemId: string,
    updates: Partial<
      Pick<EventMenuItem, "name" | "pricePaise" | "availability" | "description">
    >
  ): Promise<EventMenuItem> {
    const res = await apiClient.put<EventMenuItem>(
      API_ENDPOINTS.manager.events.menuUpdate(eventId, itemId),
      { ...updates, branchId }
    );
    return res.data;
  }

  async removeEventMenuItem(
    branchId: string,
    eventId: string,
    itemId: string
  ): Promise<void> {
    await apiClient.delete(
      API_ENDPOINTS.manager.events.menuRemove(eventId, itemId),
      { params: { branchId } }
    );
  }

  async listWaitersAndAssignments(branchId: string): Promise<{
    waiters: WaiterStaffProfile[];
    assignments: WaiterAssignment[];
  }> {
    const [wRes, aRes] = await Promise.all([
      apiClient.get<WaiterStaffProfile[]>(
        API_ENDPOINTS.manager.assignments.waiters,
        { params: { branchId } }
      ),
      apiClient.get<WaiterAssignment[]>(
        API_ENDPOINTS.manager.assignments.list,
        { params: { branchId } }
      ),
    ]);
    return { waiters: wRes.data, assignments: aRes.data };
  }

  async previewAssignmentConflicts(
    branchId: string,
    input: CreateAssignmentInput
  ): Promise<{ dates: string[]; conflicts: AssignmentConflict[] }> {
    const res = await apiClient.get<{
      dates: string[];
      conflicts: AssignmentConflict[];
    }>(API_ENDPOINTS.manager.assignments.conflicts, {
      params: { branchId, waiterId: input.waiterId, shiftType: input.shiftType },
    });
    return res.data;
  }

  async createAssignments(
    branchId: string,
    input: CreateAssignmentInput
  ): Promise<WaiterAssignment[]> {
    const res = await apiClient.post<WaiterAssignment[]>(
      API_ENDPOINTS.manager.assignments.create,
      { ...input, branchId }
    );
    return res.data;
  }

  async updateAssignment(
    branchId: string,
    assignmentId: string,
    updates: Partial<Pick<WaiterAssignment, "shiftType" | "zone" | "notes">>
  ): Promise<WaiterAssignment> {
    const res = await apiClient.put<WaiterAssignment>(
      API_ENDPOINTS.manager.assignments.update(assignmentId),
      { ...updates, branchId }
    );
    return res.data;
  }

  async cancelAssignment(
    branchId: string,
    assignmentId: string
  ): Promise<WaiterAssignment> {
    const res = await apiClient.delete<WaiterAssignment>(
      API_ENDPOINTS.manager.assignments.remove(assignmentId),
      { params: { branchId } }
    );
    return res.data;
  }

  async listCustomersAndDining(branchId: string): Promise<{
    customers: CustomerProfile[];
    orders: ManagerOrder[];
  }> {
    const [cRes, oRes] = await Promise.all([
      apiClient.get<CustomerProfile[]>(API_ENDPOINTS.manager.customers.list, {
        params: { branchId },
      }),
      apiClient.get<ManagerOrder[]>(API_ENDPOINTS.manager.orders.active, {
        params: { branchId },
      }),
    ]);
    return { customers: cRes.data, orders: oRes.data };
  }

  async getCustomerById(
    branchId: string,
    customerId: string
  ): Promise<{ customer: CustomerProfile; orders: ManagerOrder[] } | null> {
    const res = await apiClient.get<{
      customer: CustomerProfile;
      orders: ManagerOrder[];
    }>(API_ENDPOINTS.manager.customers.detail(customerId), {
      params: { branchId },
    });
    return res.data;
  }

  async listActiveOrders(branchId: string): Promise<ManagerOrder[]> {
    const res = await apiClient.get<ManagerOrder[]>(
      API_ENDPOINTS.manager.orders.active,
      { params: { branchId } }
    );
    return res.data;
  }

  async updateOrderStatus(
    branchId: string,
    orderId: string,
    status: ManagerOrderStatus
  ): Promise<ManagerOrder> {
    const res = await apiClient.patch<ManagerOrder>(
      API_ENDPOINTS.manager.orders.detail(orderId),
      { status, branchId }
    );
    return res.data;
  }

  async applyOrderDiscount(
    branchId: string,
    input: ApplyDiscountInput
  ): Promise<ManagerOrder> {
    const res = await apiClient.post<ManagerOrder>(
      API_ENDPOINTS.manager.orders.applyDiscount(input.orderId),
      { ...input, branchId }
    );
    return res.data;
  }

  async listWhatsAppState(branchId: string): Promise<{
    campaigns: WhatsAppCampaign[];
    audiences: WhatsAppAudience[];
    events: RestaurantEvent[];
    sampleCustomerName: string;
    restaurantName: string;
  }> {
    const [cRes, aRes, eRes] = await Promise.all([
      apiClient.get<WhatsAppCampaign[]>(
        API_ENDPOINTS.manager.whatsapp.campaigns,
        { params: { branchId } }
      ),
      apiClient.get<WhatsAppAudience[]>(
        API_ENDPOINTS.manager.whatsapp.audience,
        { params: { branchId } }
      ),
      apiClient.get<RestaurantEvent[]>(API_ENDPOINTS.manager.events.list, {
        params: { branchId },
      }),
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
    branchId: string,
    input: SaveWhatsAppCampaignInput,
    targetStatus: "Draft" | "Scheduled"
  ): Promise<WhatsAppCampaign> {
    const res = await apiClient.post<WhatsAppCampaign>(
      API_ENDPOINTS.manager.whatsapp.createCampaign,
      { ...input, branchId, status: targetStatus }
    );
    return res.data;
  }

  async simulateSendCampaign(
    branchId: string,
    campaignId: string
  ): Promise<WhatsAppCampaign> {
    const res = await apiClient.post<WhatsAppCampaign>(
      API_ENDPOINTS.manager.whatsapp.simulateSend(campaignId),
      { branchId }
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
