import type {
  AIConversationMessage,
  CustomerAddonOption,
  CustomerCombinationCard,
  CustomerComplaint,
  CustomerFrequentPair,
  CustomerPaymentRecord,
  CustomerSelfProfile,
  CustomerVoucher,
  DiscoveryBranch,
  DiscoveryRestaurant,
  FoodReview,
} from "@/types/customer";
import type { ManagerOrder, RestaurantBranch, RestaurantTable } from "@/types/manager";

export const INITIAL_DISCOVERY_RESTAURANTS: DiscoveryRestaurant[] = [
  {
    id: "rest_urban_kitchen",
    name: "The Urban Kitchen",
    tagline: "Contemporary Indian, Wood-Fired Classics & Seasonal Festivals",
    cuisine: "North Indian · Wood-Fired · Bengali Specials",
    logoImage: "/images/hero-dish.jpg",
    rating: 4.8,
    reviewCount: 428,
    isPrimarySharedBrand: true,
    branchIds: ["br_durgapur", "br_city_centre", "br_kolkata"],
  },
  {
    id: "rest_saffron_clay",
    name: "Saffron & Clay Bistro",
    tagline: "Slow-Cooked Heritage Bowls & Artisan Cafe Pairings",
    cuisine: "Artisan Pasta · Tandoor · Craft Desserts",
    logoImage: "/images/dining-experience.jpg",
    rating: 4.6,
    reviewCount: 194,
    isPrimarySharedBrand: false,
    branchIds: ["br_saffron_dgp", "br_saffron_kol"],
  },
];

export const EXTRA_CUSTOMER_BRANCHES: RestaurantBranch[] = [
  {
    id: "br_saffron_dgp",
    name: "Bidhan Nagar, Durgapur",
    code: "SC-DGP-01",
    address: "18 Bidhan Nagar Avenue, Durgapur, WB 713212",
    contactNumber: "+91 343 260 1122",
    managerId: "mgr_saffron_01",
    status: "active",
    isDefault: false,
  },
  {
    id: "br_saffron_kol",
    name: "Ballygunge, Kolkata",
    code: "SC-KOL-02",
    address: "29 Hindustan Park, Ballygunge, Kolkata, WB 700029",
    contactNumber: "+91 33 4065 3399",
    managerId: "mgr_saffron_01",
    status: "active",
    isDefault: false,
  },
];

export const EXTRA_CUSTOMER_TABLES: RestaurantTable[] = [
  {
    id: "tbl_sc_dgp_1",
    branchId: "br_saffron_dgp",
    tableNumber: "S-01",
    capacity: 2,
    type: "indoor",
    floorSection: "Bistro Front",
    status: "available",
    isArchived: false,
  },
  {
    id: "tbl_sc_dgp_2",
    branchId: "br_saffron_dgp",
    tableNumber: "S-02",
    capacity: 4,
    type: "outdoor",
    floorSection: "Courtyard",
    status: "available",
    isArchived: false,
  },
  {
    id: "tbl_sc_kol_1",
    branchId: "br_saffron_kol",
    tableNumber: "B-01",
    capacity: 4,
    type: "indoor",
    floorSection: "Heritage Lounge",
    status: "available",
    isArchived: false,
  },
];

export const BRANCH_GEO_METADATA: Record<
  string,
  Omit<DiscoveryBranch, keyof RestaurantBranch>
> = {
  br_durgapur: {
    restaurantId: "rest_urban_kitchen",
    restaurantName: "The Urban Kitchen",
    latitude: 23.5498,
    longitude: 87.2916,
    openHours: "11:00 AM – 11:30 PM",
    isOpenNow: true,
  },
  br_city_centre: {
    restaurantId: "rest_urban_kitchen",
    restaurantName: "The Urban Kitchen",
    latitude: 23.5372,
    longitude: 87.3189,
    openHours: "11:30 AM – 11:00 PM",
    isOpenNow: true,
  },
  br_kolkata: {
    restaurantId: "rest_urban_kitchen",
    restaurantName: "The Urban Kitchen",
    latitude: 22.5518,
    longitude: 88.3527,
    openHours: "12:00 PM – 11:45 PM",
    isOpenNow: true,
  },
  br_saffron_dgp: {
    restaurantId: "rest_saffron_clay",
    restaurantName: "Saffron & Clay Bistro",
    latitude: 23.5245,
    longitude: 87.3451,
    openHours: "11:00 AM – 10:30 PM",
    isOpenNow: true,
  },
  br_saffron_kol: {
    restaurantId: "rest_saffron_clay",
    restaurantName: "Saffron & Clay Bistro",
    latitude: 22.5194,
    longitude: 88.3638,
    openHours: "12:00 PM – 11:00 PM",
    isOpenNow: true,
  },
};

export const INITIAL_CUSTOMER_ADDONS: CustomerAddonOption[] = [
  {
    id: "caddon_raita",
    name: "Cucumber Mint Raita",
    category: "Sides",
    pricePaise: 6500,
    dietary: "veg",
    applicableCategories: ["Signature Mains", "Rich Curries", "Festival Specials"],
  },
  {
    id: "caddon_salad",
    name: "Fresh Kachumber Salad",
    category: "Sides",
    pricePaise: 5500,
    dietary: "veg",
    applicableCategories: ["Signature Mains", "Tandoor Starters", "Rich Curries"],
  },
  {
    id: "caddon_garlic_bread",
    name: "Roasted Garlic Bread",
    category: "Sides",
    pricePaise: 12000,
    dietary: "veg",
    applicableCategories: ["Wood-Fired", "Artisan Pasta"],
  },
  {
    id: "caddon_extra_cheese",
    name: "Extra Buffalo Mozzarella",
    category: "Topping",
    pricePaise: 5500,
    dietary: "veg",
    applicableCategories: ["Wood-Fired", "Artisan Pasta"],
  },
  {
    id: "caddon_cold_drink",
    name: "Fresh Lime Mint Soda",
    category: "Beverages",
    pricePaise: 8500,
    dietary: "veg",
    applicableCategories: [
      "Signature Mains",
      "Tandoor Starters",
      "Wood-Fired",
      "Rich Curries",
      "Artisan Pasta",
      "Festival Specials",
    ],
  },
  {
    id: "caddon_naan",
    name: "Extra Butter Naan",
    category: "Breads & Sides",
    pricePaise: 7500,
    dietary: "veg",
    applicableCategories: ["Rich Curries", "Tandoor Starters"],
  },
];

export const INITIAL_CUSTOMER_COMBINATIONS: CustomerCombinationCard[] = [
  {
    id: "ccombo_1",
    name: "Royal Biryani Meal",
    items: ["Chicken Biryani", "Cucumber Mint Raita", "Fresh Lime Soda"],
    combinedPricePaise: 44000,
    savingsLabel: "Save ₹70",
    reason: "Complete aromatic dum meal with cooling raita & refresher.",
  },
  {
    id: "ccombo_2",
    name: "Tandoor & Bread Duo",
    items: ["Paneer Tikka", "2× Butter Naan"],
    combinedPricePaise: 39500,
    savingsLabel: "Save ₹45",
    reason: "Charred cottage cheese skewers paired with clay-oven naan.",
  },
  {
    id: "ccombo_3",
    name: "Wood-Fired Pizza Combo",
    items: ["Margherita Pizza", "Roasted Garlic Bread"],
    combinedPricePaise: 41000,
    savingsLabel: "Save ₹30",
    reason: "Hand-stretched sourdough pizza with warm herb garlic bread.",
  },
];

export const INITIAL_CUSTOMER_FREQUENT_PAIRS: CustomerFrequentPair[] = [
  {
    id: "cfp_1",
    primaryItem: "Chicken Biryani",
    complementaryItem: "Cucumber Mint Raita",
    pairPercentage: 91,
    explanation: "91% of guests add cooling mint raita with biryani.",
  },
  {
    id: "cfp_2",
    primaryItem: "Butter Chicken",
    complementaryItem: "Butter Naan",
    pairPercentage: 86,
    explanation: "Guests typically pair makhani gravy with 2× butter naan.",
  },
  {
    id: "cfp_3",
    primaryItem: "Margherita Pizza",
    complementaryItem: "Roasted Garlic Bread",
    pairPercentage: 78,
    explanation: "Great warm starter while the wood-fired pizza bakes.",
  },
];

export const INITIAL_CUSTOMER_VOUCHERS: CustomerVoucher[] = [
  {
    id: "vch_welcome10",
    code: "WELCOME10",
    title: "Welcome 10% Off",
    description: "Enjoy 10% off on orders above ₹300 (up to ₹150 discount).",
    discountType: "percentage",
    discountValue: 10,
    minOrderPaise: 30000,
    maxDiscountPaise: 15000,
    validFrom: "2026-01-01T00:00:00+05:30",
    validUntil: "2027-12-31T23:59:59+05:30",
    applicableBranchIds: [],
    applicableCategories: [],
    applicableEventIds: [],
    usageLimitPerCustomer: 3,
    usedCountByCustomer: 0,
  },
  {
    id: "vch_food50",
    code: "FOOD50",
    title: "Flat ₹50 Off",
    description: "Flat ₹50 discount on orders of ₹400 or more.",
    discountType: "fixed",
    discountValue: 5000,
    minOrderPaise: 40000,
    validFrom: "2026-01-01T00:00:00+05:30",
    validUntil: "2027-12-31T23:59:59+05:30",
    applicableBranchIds: [],
    applicableCategories: [],
    applicableEventIds: [],
    usageLimitPerCustomer: 5,
    usedCountByCustomer: 0,
  },
  {
    id: "vch_festival20",
    code: "FESTIVAL20",
    title: "Festival 20% Off",
    description:
      "20% off (up to ₹200) on orders containing Festival Specials at Durgapur or City Centre.",
    discountType: "percentage",
    discountValue: 20,
    minOrderPaise: 35000,
    maxDiscountPaise: 20000,
    validFrom: "2026-11-20T00:00:00+05:30",
    validUntil: "2026-12-31T23:59:59+05:30",
    applicableBranchIds: ["br_durgapur", "br_city_centre"],
    applicableCategories: ["Festival Specials", "Signature Mains"],
    applicableEventIds: [],
    usageLimitPerCustomer: 2,
    usedCountByCustomer: 0,
  },
  {
    id: "vch_weekend15",
    code: "WEEKEND15",
    title: "Weekend 15% Dining Special",
    description: "15% off (up to ₹180) on orders ₹500+ across Kolkata & Durgapur.",
    discountType: "percentage",
    discountValue: 15,
    minOrderPaise: 50000,
    maxDiscountPaise: 18000,
    validFrom: "2026-11-01T00:00:00+05:30",
    validUntil: "2027-03-31T23:59:59+05:30",
    applicableBranchIds: [],
    applicableCategories: [],
    applicableEventIds: [],
    usageLimitPerCustomer: 2,
    usedCountByCustomer: 0,
  },
];

export const INITIAL_CUSTOMER_SELF_PROFILE: CustomerSelfProfile = {
  id: "cust_arjun",
  name: "Arjun Sharma",
  email: "arjun.sharma@example.com",
  phone: "+91 98300 48210",
  avatarInitials: "AS",
  avatarColor: "#E06D2B",
  dietaryPreference: "both",
  spicePreference: "Medium",
  favoriteCategories: ["Signature Mains", "Rich Curries", "Beverages"],
  favoriteFoodIds: ["dish_chicken_biryani", "dish_paneer_tikka"],
  voluntaryAllergies: ["Peanuts"],
};

export const INITIAL_CUSTOMER_PAST_ORDER: ManagerOrder = {
  id: "ORD-4750",
  branchId: "br_durgapur",
  tableId: "tbl_dgp_t02",
  customerId: "cust_arjun",
  customerName: "Arjun Sharma",
  tableNumber: "T-02",
  waiterId: "wtr_pratik_01",
  waiterName: "Pratik Das",
  items: [
    {
      id: "oi_past_1",
      foodItemId: "dish_chicken_biryani",
      name: "Chicken Biryani",
      quantity: 1,
      unitPricePaise: 36000,
      customizations: ["Extra Raita"],
      dietary: "non-veg",
    },
    {
      id: "oi_past_2",
      foodItemId: "dish_paneer_tikka",
      name: "Paneer Tikka",
      quantity: 1,
      unitPricePaise: 29000,
      customizations: ["Low Oil"],
      dietary: "veg",
    },
  ],
  subtotalPaise: 65000,
  discountAmountPaise: 0,
  taxPaise: 3250,
  totalPaise: 68250,
  status: "Completed",
  paymentStatus: "Successful",
  paymentId: "pay_seed_4750",
  orderSource: "customer",
  diningSessionActive: false,
  createdAt: "2026-11-24T19:45:00+05:30",
  discounts: [],
};

export const INITIAL_CUSTOMER_PAYMENTS: CustomerPaymentRecord[] = [
  {
    id: "pay_seed_4750",
    orderId: "ORD-4750",
    branchId: "br_durgapur",
    branchName: "Durgapur",
    restaurantName: "The Urban Kitchen",
    amountPaise: 68250,
    method: "upi",
    status: "Successful",
    transactionRef: "SW-UPI-261124-4750",
    paidAt: "2026-11-24T20:20:00+05:30",
    createdAt: "2026-11-24T20:19:00+05:30",
  },
];

export const INITIAL_FOOD_REVIEWS: FoodReview[] = [
  {
    id: "rev_1",
    foodItemId: "dish_chicken_biryani",
    foodName: "Chicken Biryani",
    orderId: "ORD-4750",
    branchId: "br_durgapur",
    customerId: "cust_arjun",
    customerDisplayName: "Arjun Sharma",
    rating: 5,
    comment:
      "Fragrant saffron rice, tender pieces, and the mint raita pairing was spot-on.",
    verifiedPurchase: true,
    createdAt: "2026-11-24T21:10:00+05:30",
  },
  {
    id: "rev_2",
    foodItemId: "dish_margherita_pizza",
    foodName: "Margherita Pizza",
    orderId: "ORD-4812",
    branchId: "br_durgapur",
    customerId: "cust_sneha",
    customerDisplayName: "Sneha Mukherjee",
    rating: 5,
    comment:
      "Blistered sourdough crust with fresh basil and light buffalo mozzarella.",
    verifiedPurchase: true,
    createdAt: "2026-11-25T20:30:00+05:30",
  },
];

export const INITIAL_CUSTOMER_COMPLAINTS: CustomerComplaint[] = [
  {
    id: "cmp_cust_1",
    customerId: "cust_arjun",
    branchId: "br_durgapur",
    orderId: "ORD-4750",
    foodItemId: "dish_paneer_tikka",
    foodName: "Paneer Tikka",
    category: "Delayed preparation",
    description:
      "Starter arrived 8 minutes after the main biryani during evening rush, though taste was great.",
    status: "Resolved",
    resolutionNote:
      "Kitchen pacing adjusted and courtesy beverage note added by Shift Manager.",
    createdAt: "2026-11-24T21:15:00+05:30",
  },
];

export const INITIAL_AI_CONVERSATION: AIConversationMessage[] = [
  {
    id: "ai_msg_welcome",
    role: "assistant",
    content:
      "Hello! I'm your Smart Waiter Dining Assistant (Demo Mode). Ask me for vegetarian picks, dishes under ₹300, biryani pairings, active festival specials, or check your active order status.",
    timestamp: "2026-11-28T13:00:00+05:30",
    toolsUsed: ["get_recommendations"],
  },
];
