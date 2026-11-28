import type {
  DietaryPreference,
  EventStatus,
  FoodAvailability,
  FoodCategory,
  ManagerOrder,
  RestaurantBranch,
  RestaurantEvent,
  RestaurantTable,
  SpiceLevel,
} from "@/types/manager";

export interface DiscoveryBranch extends RestaurantBranch {
  restaurantId: string;
  restaurantName: string;
  latitude: number;
  longitude: number;
  openHours: string;
  isOpenNow: boolean;
  distanceKm?: number;
}

export interface DiscoveryRestaurant {
  id: string;
  name: string;
  tagline: string;
  cuisine: string;
  logoImage: string;
  rating: number;
  reviewCount: number;
  isPrimarySharedBrand: boolean;
  branchIds: string[];
}

export interface CustomerAddonOption {
  id: string;
  name: string;
  category: string;
  pricePaise: number;
  dietary: DietaryPreference;
  applicableCategories: FoodCategory[];
}

export interface CustomerFoodItem {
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
  rating: number;
  reviewCount: number;
  ordersToday: number;
  ordersWeek: number;
  ordersMonth: number;
  isEventItem?: boolean;
  eventId?: string;
}

export interface CustomerCategorySummary {
  id: string;
  name: FoodCategory;
  slug: string;
  itemCount: number;
  coverImage: string;
}

export interface CustomerCartItem {
  id: string;
  branchId: string;
  foodItemId: string;
  eventId?: string;
  name: string;
  image: string;
  dietary: DietaryPreference;
  unitPricePaise: number;
  quantity: number;
  selectedCustomizations: string[];
  selectedAddons: CustomerAddonOption[];
  preparationNote?: string;
}

export interface CustomerVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number; // % or paise
  minOrderPaise: number;
  maxDiscountPaise?: number;
  validFrom: string; // ISO 8601
  validUntil: string; // ISO 8601
  applicableBranchIds: string[]; // empty => all branches
  applicableCategories: FoodCategory[]; // empty => all categories
  applicableEventIds: string[]; // empty => all orders
  usageLimitPerCustomer: number;
  usedCountByCustomer: number;
}

export interface VoucherEvaluationResult {
  eligible: boolean;
  reason?: string;
  discountAmountPaise: number;
}

export interface CustomerCartSummary {
  items: CustomerCartItem[];
  itemCount: number;
  subtotalPaise: number;
  voucherCode?: string;
  voucherDiscountPaise: number;
  taxRatePercent: number;
  taxPaise: number;
  finalPayablePaise: number;
}

export type PaymentMethod = "upi" | "card" | "cash";

export type PaymentStatus =
  | "Pending"
  | "Processing"
  | "Successful"
  | "Failed"
  | "Refunded";

export interface CustomerPaymentRecord {
  id: string;
  orderId: string;
  branchId: string;
  branchName: string;
  restaurantName: string;
  amountPaise: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef: string;
  paidAt?: string; // ISO 8601
  createdAt: string; // ISO 8601
}

export interface FoodReview {
  id: string;
  foodItemId: string;
  foodName: string;
  orderId: string;
  branchId: string;
  customerId: string;
  customerDisplayName: string;
  rating: number; // 1 - 5
  comment: string;
  imageUrl?: string;
  verifiedPurchase: boolean;
  createdAt: string; // ISO 8601
  updatedAt?: string; // ISO 8601
}

export type ComplaintCategory =
  | "Food quality"
  | "Wrong food delivered"
  | "Delayed preparation"
  | "Missing items"
  | "Billing/payment"
  | "Staff behaviour"
  | "Other";

export type ComplaintStatus =
  | "Submitted"
  | "Under Review"
  | "In Progress"
  | "Resolved"
  | "Rejected";

export interface CustomerComplaint {
  id: string;
  customerId: string;
  branchId: string;
  orderId: string;
  foodItemId?: string;
  foodName?: string;
  category: ComplaintCategory;
  description: string;
  attachmentName?: string;
  status: ComplaintStatus;
  resolutionNote?: string;
  createdAt: string; // ISO 8601
}

export interface CustomerSelfProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarInitials: string;
  avatarColor: string;
  dietaryPreference: "veg" | "non-veg" | "both";
  spicePreference: SpiceLevel;
  favoriteCategories: FoodCategory[];
  favoriteFoodIds: string[];
  voluntaryAllergies: string[];
}

export interface CustomerEventBundle {
  event: RestaurantEvent & { effectiveStatus: EventStatus };
  items: CustomerFoodItem[];
}

export interface CustomerCombinationCard {
  id: string;
  name: string;
  items: string[];
  combinedPricePaise: number;
  savingsLabel: string;
  reason: string;
}

export interface CustomerFrequentPair {
  id: string;
  primaryItem: string;
  complementaryItem: string;
  pairPercentage: number;
  explanation: string;
}

export interface CustomerDashboardData {
  restaurant: DiscoveryRestaurant;
  branch: DiscoveryBranch;
  categories: CustomerCategorySummary[];
  recommendedItems: CustomerFoodItem[];
  trendingToday: CustomerFoodItem[];
  activeEvents: CustomerEventBundle[];
  popularCombinations: CustomerCombinationCard[];
  frequentlyOrderedTogether: CustomerFrequentPair[];
  recommendedAddons: CustomerAddonOption[];
  vouchers: CustomerVoucher[];
  recentOrders: ManagerOrder[];
  availableTables: RestaurantTable[];
}

export type AIToolName =
  | "search_food"
  | "get_food_details"
  | "get_trending_food"
  | "get_active_events"
  | "get_recommendations"
  | "get_cart"
  | "add_to_cart"
  | "remove_from_cart"
  | "update_cart_quantity"
  | "get_active_order_status";

export interface AIPendingAction {
  id: string;
  tool: "add_to_cart" | "remove_from_cart" | "update_cart_quantity";
  label: string;
  items: { foodItemId: string; name: string; quantity: number }[];
  confirmed?: boolean;
}

export interface AIConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string; // ISO 8601
  recommendedFoods?: CustomerFoodItem[];
  pendingAction?: AIPendingAction;
  toolsUsed?: AIToolName[];
}
