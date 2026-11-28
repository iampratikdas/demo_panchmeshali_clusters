"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type {
  CustomerCartSummary,
  CustomerSelfProfile,
  DiscoveryBranch,
  DiscoveryRestaurant,
} from "@/types/customer";
import type { ManagerOrder } from "@/types/manager";

const CUSTOMER_BRANCH_STORAGE_KEY = "smart_waiter_customer_branch";
const CUSTOMER_VOUCHER_STORAGE_KEY = "smart_waiter_customer_voucher";

export type GeolocationStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "unsupported";

interface StoredBranchSelection {
  restaurantId: string;
  branchId: string;
}

interface CustomerContextValue {
  isHydrated: boolean;
  isSwitchingBranch: boolean;
  restaurants: DiscoveryRestaurant[];
  branches: DiscoveryBranch[];
  selectedRestaurant: DiscoveryRestaurant | null;
  selectedBranch: DiscoveryBranch | null;
  selectedBranchId: string;
  hasConfirmedBranch: boolean;
  isBranchModalOpen: boolean;
  openBranchModal: () => void;
  closeBranchModal: () => void;
  selectBranch: (branchId: string) => Promise<void>;
  geolocationStatus: GeolocationStatus;
  geolocationError: string | null;
  userCoords: { latitude: number; longitude: number } | null;
  requestLocation: () => void;
  cartSummary: CustomerCartSummary;
  appliedVoucherCode: string;
  applyVoucherCode: (code: string) => Promise<void>;
  refreshCustomerData: () => Promise<void>;
  orders: ManagerOrder[];
  activeOrdersCount: number;
  profile: CustomerSelfProfile | null;
}

const EMPTY_CART: CustomerCartSummary = {
  items: [],
  itemCount: 0,
  subtotalPaise: 0,
  voucherDiscountPaise: 0,
  taxRatePercent: 5,
  taxPaise: 0,
  finalPayablePaise: 0,
};

const CustomerContext = createContext<CustomerContextValue | null>(null);

function readStoredBranch(): StoredBranchSelection | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_BRANCH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBranchSelection>;
    if (
      typeof parsed.branchId === "string" &&
      parsed.branchId.trim().length > 0
    ) {
      return {
        restaurantId:
          typeof parsed.restaurantId === "string"
            ? parsed.restaurantId
            : "rest_urban_kitchen",
        branchId: parsed.branchId,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredBranch(selection: StoredBranchSelection): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CUSTOMER_BRANCH_STORAGE_KEY,
      JSON.stringify(selection)
    );
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function readStoredVoucher(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(CUSTOMER_VOUCHER_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeStoredVoucher(code: string): void {
  if (typeof window === "undefined") return;
  try {
    if (code.trim()) {
      window.localStorage.setItem(
        CUSTOMER_VOUCHER_STORAGE_KEY,
        code.trim().toUpperCase()
      );
    } else {
      window.localStorage.removeItem(CUSTOMER_VOUCHER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function CustomerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const service = useMemo(() => getCustomerService(), []);

  const [isHydrated, setIsHydrated] = useState(false);
  const [isSwitchingBranch, setIsSwitchingBranch] = useState(false);
  const [restaurants, setRestaurants] = useState<DiscoveryRestaurant[]>([]);
  const [branches, setBranches] = useState<DiscoveryBranch[]>([]);
  const [selectedBranchId, setSelectedBranchId] =
    useState<string>("branch_durgapur");
  const [hasConfirmedBranch, setHasConfirmedBranch] = useState(true);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);

  const [geolocationStatus, setGeolocationStatus] =
    useState<GeolocationStatus>("idle");
  const [geolocationError, setGeolocationError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [cartSummary, setCartSummary] =
    useState<CustomerCartSummary>(EMPTY_CART);
  const [appliedVoucherCode, setAppliedVoucherCode] = useState("");
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [profile, setProfile] = useState<CustomerSelfProfile | null>(null);

  const loadSnapshot = useCallback(
    async (
      branchId: string,
      voucherCode: string,
      coords: { latitude: number; longitude: number } | null
    ) => {
      const [discovery, nextCart, nextOrders, nextProfile] = await Promise.all([
        service.discoverRestaurantsAndBranches(coords),
        service.getCartSummary(branchId, voucherCode || undefined),
        service.listOrders(),
        service.getProfile(),
      ]);

      setRestaurants(discovery.restaurants);
      setBranches(discovery.branches);
      setCartSummary(nextCart);
      setOrders(nextOrders);
      setProfile(nextProfile);
    },
    [service]
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const stored = readStoredBranch();
      const storedVoucher = readStoredVoucher();
      const initialBranch = stored?.branchId ?? "branch_durgapur";

      const discovery = await service.discoverRestaurantsAndBranches(null);
      if (!active) return;

      const branchExists = discovery.branches.some(
        (b) => b.id === initialBranch
      );
      const validBranchId = branchExists
        ? initialBranch
        : discovery.branches[0]?.id ?? "branch_durgapur";

      setSelectedBranchId(validBranchId);
      setAppliedVoucherCode(storedVoucher);
      setHasConfirmedBranch(Boolean(stored && branchExists));
      setIsBranchModalOpen(!stored || !branchExists);

      await loadSnapshot(validBranchId, storedVoucher, null);
      if (!active) return;
      setIsHydrated(true);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [loadSnapshot, service]);

  useEffect(() => {
    if (!isHydrated) return;
    return subscribeSharedStore(() => {
      void loadSnapshot(selectedBranchId, appliedVoucherCode, userCoords);
    });
  }, [
    appliedVoucherCode,
    isHydrated,
    loadSnapshot,
    selectedBranchId,
    userCoords,
  ]);

  const requestLocation = useCallback(() => {
    if (
      typeof window === "undefined" ||
      typeof navigator === "undefined" ||
      !("geolocation" in navigator)
    ) {
      setGeolocationStatus("unsupported");
      setGeolocationError(
        "Browser location detection is unavailable. Choose your restaurant and branch manually below."
      );
      return;
    }

    setGeolocationStatus("requesting");
    setGeolocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setUserCoords(coords);
        setGeolocationStatus("granted");
        setGeolocationError(null);
        void service
          .discoverRestaurantsAndBranches(coords)
          .then((discovery) => {
            setRestaurants(discovery.restaurants);
            setBranches(discovery.branches);
          });
      },
      (err) => {
        setGeolocationStatus("denied");
        setGeolocationError(
          err.code === err.PERMISSION_DENIED
            ? "Location access was declined. Select any city or branch manually below."
            : "Could not detect current coordinates. Select your branch manually below."
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 6500,
        maximumAge: 60_000,
      }
    );
  }, [service]);

  const selectBranch = useCallback(
    async (branchId: string) => {
      const target = branches.find((b) => b.id === branchId);
      const restId = target?.restaurantId ?? "rest_urban_kitchen";
      setIsSwitchingBranch(true);
      setSelectedBranchId(branchId);
      setHasConfirmedBranch(true);
      setIsBranchModalOpen(false);
      writeStoredBranch({ restaurantId: restId, branchId });

      try {
        await loadSnapshot(branchId, appliedVoucherCode, userCoords);
      } finally {
        setIsSwitchingBranch(false);
      }
    },
    [appliedVoucherCode, branches, loadSnapshot, userCoords]
  );

  const applyVoucherCode = useCallback(
    async (code: string) => {
      const normalized = code.trim().toUpperCase();
      setAppliedVoucherCode(normalized);
      writeStoredVoucher(normalized);
      const updatedCart = await service.getCartSummary(
        selectedBranchId,
        normalized || undefined
      );
      setCartSummary(updatedCart);
    },
    [selectedBranchId, service]
  );

  const refreshCustomerData = useCallback(async () => {
    await loadSnapshot(selectedBranchId, appliedVoucherCode, userCoords);
  }, [appliedVoucherCode, loadSnapshot, selectedBranchId, userCoords]);

  const openBranchModal = useCallback(() => {
    setIsBranchModalOpen(true);
  }, []);

  const closeBranchModal = useCallback(() => {
    if (!hasConfirmedBranch) {
      const defaultBranch =
        branches.find((b) => b.id === selectedBranchId) ?? branches[0];
      if (defaultBranch) {
        writeStoredBranch({
          restaurantId: defaultBranch.restaurantId,
          branchId: defaultBranch.id,
        });
        setHasConfirmedBranch(true);
      }
    }
    setIsBranchModalOpen(false);
  }, [branches, hasConfirmedBranch, selectedBranchId]);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? branches[0] ?? null,
    [branches, selectedBranchId]
  );

  const selectedRestaurant = useMemo(() => {
    if (!selectedBranch) return restaurants[0] ?? null;
    return (
      restaurants.find((r) => r.id === selectedBranch.restaurantId) ??
      restaurants[0] ??
      null
    );
  }, [restaurants, selectedBranch]);

  const activeOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === "Pending" ||
          o.status === "Accepted" ||
          o.status === "Preparing" ||
          o.status === "Ready"
      ).length,
    [orders]
  );

  const value = useMemo<CustomerContextValue>(
    () => ({
      isHydrated,
      isSwitchingBranch,
      restaurants,
      branches,
      selectedRestaurant,
      selectedBranch,
      selectedBranchId,
      hasConfirmedBranch,
      isBranchModalOpen,
      openBranchModal,
      closeBranchModal,
      selectBranch,
      geolocationStatus,
      geolocationError,
      userCoords,
      requestLocation,
      cartSummary,
      appliedVoucherCode,
      applyVoucherCode,
      refreshCustomerData,
      orders,
      activeOrdersCount,
      profile,
    }),
    [
      isHydrated,
      isSwitchingBranch,
      restaurants,
      branches,
      selectedRestaurant,
      selectedBranch,
      selectedBranchId,
      hasConfirmedBranch,
      isBranchModalOpen,
      openBranchModal,
      closeBranchModal,
      selectBranch,
      geolocationStatus,
      geolocationError,
      userCoords,
      requestLocation,
      cartSummary,
      appliedVoucherCode,
      applyVoucherCode,
      refreshCustomerData,
      orders,
      activeOrdersCount,
      profile,
    ]
  );

  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) {
    throw new Error("useCustomer must be used within CustomerProvider.");
  }
  return ctx;
}
