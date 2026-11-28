/**
 * Smart Waiter – Manager Portal TypeScript Domain Contracts.
 *
 * Conventions:
 * - Date/time strings use ISO 8601 format with explicit offset or UTC (restaurant local timezone: Asia/Kolkata, +05:30).
 * - Monetary amounts use integer minor units (paise, 1 INR = 100 paise) to prevent floating-point rounding drift.
 */

export type FoodCategory =
  | "Signature Mains"
  | "Tandoor Starters"
  | "Wood-Fired"
  | "Rich Curries"
  | "Artisan Pasta"
  | "Breads & Sides"
  | "Beverages"
  | "Desserts"
  | "Festival Specials";

export type FoodAvailability = "available" | "unavailable" | "disabled";

export type DietaryPreference = "veg" | "non-veg";

export type SpiceLevel = "Mild" | "Medium" | "Rich" | "Hot";

export interface RestaurantDetails {
  id: string;
  name: string;
  branch: string;
  city: string;
  currencySymbol: string;
  taxRatePercent: number;
  timezone: string;
}

export interface ManagerProfile {
  id: string;
  employeeId: string;
  name: string;
  roleTitle: string;
  email: string;
  avatarInitials: string;
  avatarColor: string;
  branch: string;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  category: FoodCategory;
  pricePaise: number;
  image: string;
  dietary: DietaryPreference;
  ingredients: string[];
  prepTimeMinutes: number;
  spiceLevel: SpiceLevel;
  customizationOptions: string[];
  availability: FoodAvailability;
  popularityScore: number;
  ordersToday: number;
  ordersWeek: number;
  ordersMonth: number;
  isLowOil?: boolean;
  isDessert?: boolean;
  isBudgetFriendly?: boolean;
  hasHistoricalOrders: boolean;
  isArchived: boolean;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export type EventStatus =
  | "Draft"
  | "Scheduled"
  | "Active"
  | "Completed"
  | "Cancelled";

export type EventType =
  | "Regional Festival"
  | "Seasonal Menu"
  | "Weekend Special"
  | "Chef Tasting"
  | "Cultural Celebration";

export interface RestaurantEvent {
  id: string;
  name: string;
  description: string;
  bannerImage: string;
  eventType: EventType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  branch: string;
  status: EventStatus;
  expectedPopularity: number; // 0 - 100
  actualPopularity: number; // 0 - 100
  createdAt: string; // ISO 8601
}

export interface EventMenuItem {
  id: string;
  eventId: string;
  sourceFoodItemId?: string; // Present when linked to a main menu dish; omitted for event-exclusive dishes
  name: string;
  description: string;
  category: FoodCategory;
  pricePaise: number;
  dietary: DietaryPreference;
  image: string;
  availability: FoodAvailability;
  isEventExclusive: boolean;
}

export type ShiftType = "Morning" | "Evening" | "Split";

export type WaiterAvailabilityStatus = "Available" | "On Leave" | "Unavailable";

export type AssignmentScheduleType = "daily" | "weekly" | "monthly";

export interface Shift {
  id: string;
  name: ShiftType;
  label: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  displayTiming: string;
}

export interface WaiterStaffProfile {
  id: string;
  employeeId: string;
  name: string;
  avatarInitials: string;
  avatarColor: string;
  contactNumber: string;
  email: string;
  assignedZone: string;
  availabilityStatus: WaiterAvailabilityStatus;
  roleTitle: string;
}

export interface WaiterAssignment {
  id: string;
  waiterId: string;
  date: string; // YYYY-MM-DD
  shiftType: ShiftType;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  zone: string;
  scheduleType: AssignmentScheduleType;
  seriesId?: string;
  notes?: string;
  status: "Active" | "Cancelled";
  createdAt: string; // ISO 8601
}

export interface AssignmentConflict {
  waiterId: string;
  date: string;
  reason: string;
  conflictingAssignment?: WaiterAssignment;
}

export type MarketingConsentStatus = "opted-in" | "opted-out";

export interface MarketingConsent {
  whatsappOptIn: MarketingConsentStatus;
  consentUpdatedAt: string; // ISO 8601
}

export interface CustomerPreference {
  dietaryPreference: "veg" | "non-veg" | "both";
  preferredSpiceLevel: SpiceLevel;
  favoriteCategories: FoodCategory[];
  favoriteItems: string[];
  frequentCombinations: string[];
  specialOccasionDate?: string; // MM-DD for birthday/anniversary promo targeting
  specialOccasionLabel?: "Birthday" | "Anniversary";
}

export interface CustomerAnalytics {
  customerId: string;
  topOrderedFoods: { name: string; count: number }[];
  vegOrderPercentage: number;
  nonVegOrderPercentage: number;
  categoryBreakdown: { category: FoodCategory; percentage: number }[];
  monthlySpendingTrend: { month: string; amountPaise: number }[];
  frequentCombinations: { combination: string; timesOrdered: number }[];
  visitFrequencyLabel: string;
  visitsPerMonth: number;
  preferenceTimeline: { period: string; focus: string }[];
  demoInsights: string[];
}

export interface CustomerProfile {
  id: string;
  name: string;
  avatarInitials: string;
  avatarColor: string;
  maskedPhone: string;
  emailMasked: string;
  totalVisits: number;
  totalOrders: number;
  totalSpendingPaise: number;
  averageOrderValuePaise: number;
  lastVisitAt: string; // ISO 8601
  isCurrentlyDining: boolean;
  preferences: CustomerPreference;
  consent: MarketingConsent;
  analytics: CustomerAnalytics;
}

export type ManagerOrderStatus =
  | "Pending"
  | "Accepted"
  | "Preparing"
  | "Ready"
  | "Served";

export type DiscountType = "percentage" | "fixed";

export interface OrderDiscount {
  id: string;
  orderId: string;
  type: DiscountType;
  value: number; // Percentage (0-100) or paise amount when fixed
  discountAmountPaise: number;
  reason: string;
  managerNote?: string;
  appliedByManager: string;
  appliedAt: string; // ISO 8601
}

export interface ManagerOrderItem {
  id: string;
  foodItemId: string;
  name: string;
  quantity: number;
  unitPricePaise: number;
  customizations: string[];
  dietary: DietaryPreference;
}

export interface ManagerOrder {
  id: string;
  customerId: string;
  customerName: string;
  tableNumber: string;
  waiterId: string;
  waiterName: string;
  items: ManagerOrderItem[];
  subtotalPaise: number;
  discountAmountPaise: number;
  taxPaise: number;
  totalPaise: number;
  status: ManagerOrderStatus;
  createdAt: string; // ISO 8601
  guestNotes?: string;
  discounts: OrderDiscount[];
}

export interface DiningSession {
  sessionId: string;
  customer: CustomerProfile;
  order: ManagerOrder;
  tableNumber: string;
  waiterName: string;
  startedAt: string; // ISO 8601
}

export type WhatsAppAudienceSegment =
  | "all-opted-in"
  | "currently-dining"
  | "recently-visited"
  | "frequent"
  | "veg-preference"
  | "non-veg-preference"
  | "celebrations";

export type WhatsAppCampaignStatus = "Draft" | "Scheduled" | "Simulated Sent";

export type WhatsAppCampaignType =
  | "Food Festival"
  | "Weekend Special"
  | "New Dish Arrival"
  | "Special Discount"
  | "Seasonal Offer";

export interface WhatsAppMessageTemplate {
  id: string;
  name: string;
  campaignType: WhatsAppCampaignType;
  body: string;
}

export interface WhatsAppAudience {
  segment: WhatsAppAudienceSegment;
  label: string;
  eligibleCount: number;
  excludedOptOutCount: number;
  sampleRecipientNames: string[];
}

export interface WhatsAppCampaign {
  id: string;
  name: string;
  campaignType: WhatsAppCampaignType;
  audienceSegment: WhatsAppAudienceSegment;
  messageContent: string;
  linkedEventId?: string;
  promotionalOffer?: string;
  scheduledFor?: string; // ISO 8601
  status: WhatsAppCampaignStatus;
  recipientCount: number;
  deliveredCount: number;
  failedCount: number;
  createdAt: string; // ISO 8601
  sentAt?: string; // ISO 8601
}

export interface ManagerActivity {
  id: string;
  action: string;
  detail: string;
  timestamp: string; // ISO 8601
  category: "menu" | "event" | "assignment" | "discount" | "whatsapp";
}

export interface ManagerNotification {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  unread: boolean;
  category: "order" | "staff" | "event" | "system";
}

export interface ManagerDashboardStats {
  totalCustomersToday: number;
  activeOrders: number;
  availableFoodItems: number;
  currentlyActiveWaiters: number;
  ongoingEvents: number;
  totalSalesTodayPaise: number;
}

export interface ManagerDashboardSnapshot {
  restaurant: RestaurantDetails;
  manager: ManagerProfile;
  stats: ManagerDashboardStats;
  diningSessions: DiningSession[];
  recentOrders: ManagerOrder[];
  trendingItems: FoodItem[];
  upcomingAndActiveEvents: RestaurantEvent[];
  waiters: WaiterStaffProfile[];
  todayAssignments: WaiterAssignment[];
  recentActivities: ManagerActivity[];
  notifications: ManagerNotification[];
}

export interface SharedPocState {
  version: number;
  restaurant: RestaurantDetails;
  manager: ManagerProfile;
  foodItems: FoodItem[];
  events: RestaurantEvent[];
  eventMenuItems: EventMenuItem[];
  waiters: WaiterStaffProfile[];
  assignments: WaiterAssignment[];
  customers: CustomerProfile[];
  orders: ManagerOrder[];
  whatsappCampaigns: WhatsAppCampaign[];
  activities: ManagerActivity[];
  notifications: ManagerNotification[];
}
