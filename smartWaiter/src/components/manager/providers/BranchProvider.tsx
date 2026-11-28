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
import { getManagerService } from "@/lib/services/manager-service";
import type { RestaurantBranch } from "@/types/manager";

const SELECTED_BRANCH_STORAGE_KEY = "smart_waiter_selected_branch_id";

interface BranchContextValue {
  branches: RestaurantBranch[];
  selectedBranch: RestaurantBranch | null;
  selectedBranchId: string;
  isInitialized: boolean;
  isSwitchingBranch: boolean;
  switchBranch: (branchId: string) => void;
  refreshBranches: () => Promise<void>;
}

const BranchContext = createContext<BranchContextValue | undefined>(undefined);

function getStoredBranchId(): string | null {
  if (
    typeof window === "undefined" ||
    typeof window.localStorage === "undefined"
  ) {
    return null;
  }
  try {
    return window.localStorage.getItem(SELECTED_BRANCH_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredBranchId(branchId: string): void {
  if (
    typeof window === "undefined" ||
    typeof window.localStorage === "undefined"
  ) {
    return;
  }
  try {
    window.localStorage.setItem(SELECTED_BRANCH_STORAGE_KEY, branchId);
  } catch {
    // Ignore storage errors safely
  }
}

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const managerService = useMemo(() => getManagerService(), []);
  const [branches, setBranches] = useState<RestaurantBranch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSwitchingBranch, setIsSwitchingBranch] = useState(false);

  const loadAuthorizedBranches = useCallback(async () => {
    const { branches: authorized } =
      await managerService.listAuthorizedBranches();
    setBranches(authorized);

    const storedId = getStoredBranchId();
    const validStored = authorized.find((b) => b.id === storedId);
    const defaultBranch =
      authorized.find((b) => b.isDefault) ?? authorized[0] ?? null;

    setSelectedBranchId((prev) => {
      if (prev && authorized.some((b) => b.id === prev)) return prev;
      if (validStored) return validStored.id;
      if (defaultBranch) {
        setStoredBranchId(defaultBranch.id);
        return defaultBranch.id;
      }
      return "";
    });
    setIsInitialized(true);
  }, [managerService]);

  useEffect(() => {
    void Promise.resolve().then(loadAuthorizedBranches);
    return subscribeSharedStore(() => {
      void loadAuthorizedBranches();
    });
  }, [loadAuthorizedBranches]);

  const switchBranch = useCallback(
    (branchId: string) => {
      const target = branches.find((b) => b.id === branchId);
      if (!target || target.id === selectedBranchId) return;

      // Clear brief stale view during branch switch
      setIsSwitchingBranch(true);
      setStoredBranchId(branchId);
      setSelectedBranchId(branchId);

      setTimeout(() => {
        setIsSwitchingBranch(false);
      }, 180);
    },
    [branches, selectedBranchId]
  );

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? branches[0] ?? null,
    [branches, selectedBranchId]
  );

  const value = useMemo<BranchContextValue>(
    () => ({
      branches,
      selectedBranch,
      selectedBranchId: selectedBranch?.id ?? "",
      isInitialized,
      isSwitchingBranch,
      switchBranch,
      refreshBranches: loadAuthorizedBranches,
    }),
    [
      branches,
      selectedBranch,
      isInitialized,
      isSwitchingBranch,
      switchBranch,
      loadAuthorizedBranches,
    ]
  );

  return (
    <BranchContext.Provider value={value}>{children}</BranchContext.Provider>
  );
}

export function useBranch(): BranchContextValue {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error("useBranch must be used within a BranchProvider");
  }
  return ctx;
}
