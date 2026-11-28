import type {
  CustomerPreferenceOption,
  FrequentlyOrderedPair,
  OrderSummaryStats,
  PopularCombination,
  RecommendedAddon,
  RestaurantInfo,
  TrendingDish,
  WaiterNotification,
  WaiterOperatorProfile,
  WaiterOrderRecord,
} from "@/types/waiter";

export const MOCK_RESTAURANT_INFO: RestaurantInfo = {
  id: "rest_urban_kitchen_dgp",
  name: "The Urban Kitchen",
  branch: "Durgapur",
  currencySymbol: "₹",
  floorZoneCount: 4,
};

export const MOCK_WAITER_PROFILE: WaiterOperatorProfile = {
  id: "wtr_pratik_01",
  employeeId: "WTR-1042",
  name: "Pratik Das",
  roleTitle: "Senior Floor Specialist",
  avatarInitials: "PD",
  avatarColor: "#E06D2B",
  email: "pratik.das@urbankitchen.in",
  shift: {
    shiftName: "Morning Shift",
    timing: "09:00 AM – 05:00 PM",
    assignedTables: "Tables 01 – 14",
    status: "On Duty",
  },
};

export const MOCK_NOTIFICATIONS: WaiterNotification[] = [
  {
    id: "notif_1",
    title: "Order #ORD-4812 Ready for Pickup",
    message: "Table 06 (Chicken Biryani & Mint Raita) is plated at Pass 2.",
    timeAgo: "2m ago",
    type: "kitchen",
    unread: true,
  },
  {
    id: "notif_2",
    title: "Manager Confirmed #ORD-4815",
    message: "Paneer Tikka & Garlic Naan ticket accepted by Shift Manager.",
    timeAgo: "7m ago",
    type: "order",
    unread: true,
  },
  {
    id: "notif_3",
    title: "Chef's Afternoon Update",
    message: "Fresh batch of Wood-Fired Margherita dough ready for lunch rush.",
    timeAgo: "24m ago",
    type: "special",
    unread: false,
  },
];

export const MOCK_TRENDING_DISHES: TrendingDish[] = [
  {
    id: "dish_chicken_biryani",
    name: "Chicken Biryani",
    category: "Signature Mains",
    price: 360,
    image: "/images/dishes/chicken-biryani.jpg",
    dietary: "non-veg",
    description:
      "Slow-cooked saffron basmati layered with spiced tender chicken, crispy shallots, and mint raita.",
    ordersByPeriod: {
      today: 42,
      week: 268,
      month: 1120,
    },
    rankByPeriod: {
      today: 1,
      week: 1,
      month: 2,
    },
    popularityGrowthByPeriod: {
      today: "+26% vs avg",
      week: "+18% this week",
      month: "#2 Overall",
    },
    recommendationLabel: "Top Guest Pick",
    spiceLevel: "Medium",
  },
  {
    id: "dish_paneer_tikka",
    name: "Paneer Tikka",
    category: "Tandoor Starters",
    price: 290,
    image: "/images/dishes/paneer-tikka.jpg",
    dietary: "veg",
    description:
      "Charred cottage cheese skewers marinated in hung curd, Kashmiri chili, and roasted cumin.",
    ordersByPeriod: {
      today: 36,
      week: 214,
      month: 890,
    },
    rankByPeriod: {
      today: 2,
      week: 3,
      month: 3,
    },
    popularityGrowthByPeriod: {
      today: "+31% today",
      week: "+14% this week",
      month: "Top Vegetarian",
    },
    recommendationLabel: "Veg Bestseller",
    spiceLevel: "Medium",
    isLowOil: true,
  },
  {
    id: "dish_margherita_pizza",
    name: "Margherita Pizza",
    category: "Wood-Fired",
    price: 320,
    image: "/images/dishes/margherita-pizza.jpg",
    dietary: "veg",
    description:
      "Hand-stretched sourdough crust topped with San Marzano tomatoes, buffalo mozzarella, and basil.",
    ordersByPeriod: {
      today: 31,
      week: 245,
      month: 940,
    },
    rankByPeriod: {
      today: 3,
      week: 2,
      month: 4,
    },
    popularityGrowthByPeriod: {
      today: "+19% today",
      week: "+29% this week",
      month: "Family Favorite",
    },
    recommendationLabel: "Fast Prep · 11m",
    spiceLevel: "Mild",
    isLowOil: true,
    isBudgetFriendly: true,
  },
  {
    id: "dish_butter_chicken",
    name: "Butter Chicken",
    category: "Rich Curries",
    price: 380,
    image: "/images/dishes/butter-chicken.jpg",
    dietary: "non-veg",
    description:
      "Char-grilled chicken simmered in velvety tomato-fenugreek makhani gravy finished with cream.",
    ordersByPeriod: {
      today: 27,
      week: 208,
      month: 1185,
    },
    rankByPeriod: {
      today: 4,
      week: 4,
      month: 1,
    },
    popularityGrowthByPeriod: {
      today: "Steady Demand",
      week: "+11% this week",
      month: "#1 Monthly Icon",
    },
    recommendationLabel: "All-Time Classic",
    spiceLevel: "Mild",
  },
  {
    id: "dish_alfredo_pasta",
    name: "Alfredo Pasta",
    category: "Artisan Pasta",
    price: 310,
    image: "/images/trending-pasta.jpg",
    dietary: "veg",
    description:
      "Silky fettuccine tossed in roasted garlic parmesan cream with sweet corn and cracked pepper.",
    ordersByPeriod: {
      today: 24,
      week: 176,
      month: 760,
    },
    rankByPeriod: {
      today: 5,
      week: 5,
      month: 5,
    },
    popularityGrowthByPeriod: {
      today: "+15% lunch rush",
      week: "+12% this week",
      month: "Guest Favorite",
    },
    recommendationLabel: "Mild & Creamy",
    spiceLevel: "Mild",
    isBudgetFriendly: true,
  },
  {
    id: "dish_chocolate_brownie",
    name: "Chocolate Brownie",
    category: "Desserts",
    price: 190,
    image: "/images/dishes/chocolate-brownie.jpg",
    dietary: "veg",
    description:
      "Warm Belgian dark chocolate walnut brownie served with ganache drizzle and vanilla bean cream.",
    ordersByPeriod: {
      today: 21,
      week: 164,
      month: 695,
    },
    rankByPeriod: {
      today: 6,
      week: 6,
      month: 6,
    },
    popularityGrowthByPeriod: {
      today: "+22% post-meal",
      week: "+17% this week",
      month: "Top Dessert",
    },
    recommendationLabel: "Ideal Upsell",
    spiceLevel: "Mild",
    isDessert: true,
    isBudgetFriendly: true,
  },
];

export const MOCK_POPULAR_COMBINATIONS: PopularCombination[] = [
  {
    id: "combo_1",
    name: "Royal Biryani Meal",
    items: ["Chicken Biryani", "Cucumber Mint Raita", "Soft Drink"],
    combinedPrice: 440,
    savingsLabel: "Save ₹45",
    reason:
      "Most ordered complete lunch bundle for solo diners and quick business tables.",
    suggestedLabel: "High Conversion",
  },
  {
    id: "combo_2",
    name: "Tandoor Veg Duo",
    items: ["Paneer Tikka", "2× Butter Naan", "Mint Dip"],
    combinedPrice: 395,
    savingsLabel: "Save ₹35",
    reason:
      "Balanced starter-plus-bread pairing favored by vegetarian guests.",
    suggestedLabel: "Chef Suggested",
  },
  {
    id: "combo_3",
    name: "Wood-Fired Classic",
    items: ["Margherita Pizza", "Roasted Garlic Bread"],
    combinedPrice: 430,
    savingsLabel: "Save ₹30",
    reason:
      "Baked in the same oven cycle so both items arrive piping hot together.",
    suggestedLabel: "Fast Table Turn",
  },
  {
    id: "combo_4",
    name: "Creamy Cafe Pairing",
    items: ["Alfredo Pasta", "Classic Cold Coffee"],
    combinedPrice: 425,
    savingsLabel: "Save ₹35",
    reason:
      "Top afternoon pairing among groups and casual lunch guests.",
    suggestedLabel: "Afternoon Hit",
  },
];

export const MOCK_FREQUENTLY_TOGETHER: FrequentlyOrderedPair[] = [
  {
    id: "pair_1",
    primaryItem: "Butter Chicken",
    complementaryItem: "Butter Naan",
    pairPercentage: 86,
    explanation:
      "86% of tables ordering Butter Chicken add 2 or more Butter Naan.",
  },
  {
    id: "pair_2",
    primaryItem: "Margherita Pizza",
    complementaryItem: "Garlic Bread",
    pairPercentage: 78,
    explanation:
      "Guests share Garlic Bread as a quick warm starter while pizza bakes.",
  },
  {
    id: "pair_3",
    primaryItem: "Chicken Biryani",
    complementaryItem: "Cucumber Mint Raita",
    pairPercentage: 91,
    explanation:
      "Cooling mint raita balances spiced dum biryani for 9 out of 10 orders.",
  },
  {
    id: "pair_4",
    primaryItem: "Alfredo Pasta",
    complementaryItem: "Chocolate Brownie",
    pairPercentage: 64,
    explanation:
      "Mild pasta orders frequently finish with a warm dessert upsell.",
  },
];

export const MOCK_RECOMMENDED_ADDONS: RecommendedAddon[] = [
  {
    id: "addon_cheese",
    name: "Add Extra Cheese",
    category: "Topping",
    additionalPrice: 55,
    reason: "Popular upgrade on Margherita Pizza & Alfredo Pasta",
  },
  {
    id: "addon_garlic_bread",
    name: "Add Garlic Bread",
    category: "Side",
    additionalPrice: 120,
    reason: "Ready in 6 mins while mains cook",
  },
  {
    id: "addon_beverage",
    name: "Add Fresh Lime Soda",
    category: "Beverage",
    additionalPrice: 85,
    reason: "High-margin refreshing table pairing",
  },
  {
    id: "addon_dessert",
    name: "Add Chocolate Brownie",
    category: "Dessert",
    additionalPrice: 190,
    reason: "Best post-meal sweet finish for 2+ guests",
  },
  {
    id: "addon_paneer",
    name: "Add Extra Paneer",
    category: "Protein",
    additionalPrice: 70,
    reason: "Increases portion satisfaction for sharing",
  },
  {
    id: "addon_chicken",
    name: "Add Extra Chicken",
    category: "Protein",
    additionalPrice: 95,
    reason: "Frequently requested for pasta & biryani upgrades",
  },
];

export const MOCK_CUSTOMER_PREFERENCES: CustomerPreferenceOption[] = [
  {
    id: "vegetarian",
    label: "Prefers vegetarian food",
    shortHint: "100% veg kitchen picks",
  },
  {
    id: "non-spicy",
    label: "Avoids spicy food",
    shortHint: "Mild & soothing flavors",
  },
  {
    id: "low-oil",
    label: "Prefers low-oil dishes",
    shortHint: "Charred or light prep",
  },
  {
    id: "desserts",
    label: "Likes desserts",
    shortHint: "Sweet finish highlights",
  },
  {
    id: "budget-friendly",
    label: "Prefers budget-friendly options",
    shortHint: "Under ₹325 value picks",
  },
];

export const MOCK_ORDER_SUMMARY_STATS: OrderSummaryStats = {
  activeOrders: 6,
  awaitingManagerConfirmation: 2,
  recentlySubmitted: 14,
  avgPrepMinutes: 13,
};

export const MOCK_RECENT_ORDERS: WaiterOrderRecord[] = [
  {
    id: "ORD-4817",
    tableNumber: "Table 04",
    itemsCount: 4,
    totalAmount: 1090,
    submittedAt: "Just now",
    status: "Pending",
    guestNotes: "Less oil on Paneer Tikka",
  },
  {
    id: "ORD-4816",
    tableNumber: "Table 11",
    itemsCount: 2,
    totalAmount: 680,
    submittedAt: "4 mins ago",
    status: "Pending",
    guestNotes: "Extra cheese on Pizza",
  },
  {
    id: "ORD-4815",
    tableNumber: "Table 02",
    itemsCount: 3,
    totalAmount: 845,
    submittedAt: "9 mins ago",
    status: "Accepted",
  },
  {
    id: "ORD-4814",
    tableNumber: "Table 09",
    itemsCount: 5,
    totalAmount: 1460,
    submittedAt: "16 mins ago",
    status: "Preparing",
    guestNotes: "No chili flakes on pasta",
  },
  {
    id: "ORD-4812",
    tableNumber: "Table 06",
    itemsCount: 3,
    totalAmount: 790,
    submittedAt: "23 mins ago",
    status: "Ready",
  },
  {
    id: "ORD-4809",
    tableNumber: "Table 01",
    itemsCount: 2,
    totalAmount: 550,
    submittedAt: "38 mins ago",
    status: "Served",
  },
];
