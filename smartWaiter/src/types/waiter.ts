export type TrendingPeriod = "today" | "week" | "month";

export type DietaryType = "veg" | "non-veg";

export type OrderStatus =
  | "Pending"
  | "Accepted"
  | "Preparing"
  | "Ready"
  | "Served"
  | "Completed"
  | "Cancelled";

export type CustomerPreferenceId =
  | "vegetarian"
  | "non-spicy"
  | "low-oil"
  | "desserts"
  | "budget-friendly";

export interface RestaurantInfo {
  id: string;
  name: string;
  branch: string;
  currencySymbol: string;
  floorZoneCount: number;
}

export interface WaiterShiftInfo {
  shiftName: string;
  timing: string;
  assignedTables: string;
  status: "On Duty" | "Break" | "Off Duty";
}

export interface WaiterOperatorProfile {
  id: string;
  employeeId: string;
  name: string;
  roleTitle: string;
  avatarInitials: string;
  avatarColor: string;
  email: string;
  shift: WaiterShiftInfo;
}

export interface WaiterNotification {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  type: "order" | "kitchen" | "special";
  unread: boolean;
}

export interface TrendingDish {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  dietary: DietaryType;
  description: string;
  ordersByPeriod: Record<TrendingPeriod, number>;
  rankByPeriod: Record<TrendingPeriod, number>;
  popularityGrowthByPeriod: Record<TrendingPeriod, string>;
  recommendationLabel?: string;
  spiceLevel: "Mild" | "Medium" | "Rich";
  isLowOil?: boolean;
  isDessert?: boolean;
  isBudgetFriendly?: boolean;
}

export interface PopularCombination {
  id: string;
  name: string;
  items: string[];
  combinedPrice: number;
  savingsLabel: string;
  reason: string;
  suggestedLabel: string;
}

export interface FrequentlyOrderedPair {
  id: string;
  primaryItem: string;
  complementaryItem: string;
  pairPercentage: number;
  explanation: string;
}

export interface RecommendedAddon {
  id: string;
  name: string;
  category: string;
  additionalPrice: number;
  reason: string;
}

export interface CustomerPreferenceOption {
  id: CustomerPreferenceId;
  label: string;
  shortHint: string;
}

export interface PreferenceRecommendationItem {
  dishId: string;
  name: string;
  category: string;
  price: number;
  dietary: DietaryType;
  image: string;
  matchReason: string;
  matchedPreferences: CustomerPreferenceId[];
}

export interface OrderSummaryStats {
  activeOrders: number;
  awaitingManagerConfirmation: number;
  recentlySubmitted: number;
  avgPrepMinutes: number;
}

export interface WaiterOrderRecord {
  id: string;
  tableNumber: string;
  itemsCount: number;
  totalAmount: number;
  discountAppliedLabel?: string;
  submittedAt: string;
  status: OrderStatus;
  guestNotes?: string;
}

export interface ActiveEventMenuHighlight {
  eventId: string;
  eventName: string;
  eventType: string;
  items: {
    id: string;
    name: string;
    category: string;
    price: number;
    dietary: DietaryType;
    image: string;
  }[];
}

export interface WaiterDashboardSnapshot {
  restaurant: RestaurantInfo;
  waiter: WaiterOperatorProfile;
  notifications: WaiterNotification[];
  stats: OrderSummaryStats;
  recentOrders: WaiterOrderRecord[];
  activeEvents: ActiveEventMenuHighlight[];
  popularCombinations: PopularCombination[];
  frequentlyOrderedTogether: FrequentlyOrderedPair[];
  recommendedAddons: RecommendedAddon[];
  preferenceOptions: CustomerPreferenceOption[];
}
