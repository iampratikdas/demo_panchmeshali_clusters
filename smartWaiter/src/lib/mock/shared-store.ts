import { createInitialSharedPocState } from "@/lib/mock/manager-data";
import type { SharedPocState } from "@/types/manager";

export const SHARED_POC_STORAGE_KEY = "smart_waiter_poc_store_v3";
export const STORE_UPDATED_EVENT = "sw:store-updated";

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

/**
 * Formats integer minor units (paise) into INR display text.
 * Example: 120000 -> "₹1,200", 129465 -> "₹1,294.65"
 */
export function formatCurrencyPaise(
  paise: number,
  currencySymbol = "₹"
): string {
  const rupees = paise / 100;
  const hasDecimals = paise % 100 !== 0;
  return `${currencySymbol}${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

export function getSharedStoreState(): SharedPocState {
  if (!isBrowser()) {
    return createInitialSharedPocState();
  }

  try {
    const raw = window.localStorage.getItem(SHARED_POC_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSharedPocState();
      window.localStorage.setItem(SHARED_POC_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    const parsed = JSON.parse(raw) as Partial<SharedPocState>;
    if (
      !parsed ||
      parsed.version !== 3 ||
      !Array.isArray(parsed.branches) ||
      !Array.isArray(parsed.tables) ||
      !Array.isArray(parsed.foodItems) ||
      !Array.isArray(parsed.vouchers)
    ) {
      const seed = createInitialSharedPocState();
      window.localStorage.setItem(SHARED_POC_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    return parsed as SharedPocState;
  } catch {
    return createInitialSharedPocState();
  }
}

export function saveSharedStoreState(nextState: SharedPocState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      SHARED_POC_STORAGE_KEY,
      JSON.stringify(nextState)
    );
    window.dispatchEvent(new CustomEvent(STORE_UPDATED_EVENT));
  } catch {
    // Ignore storage quota restrictions safely
  }
}

export function updateSharedStoreState(
  updater: (current: SharedPocState) => SharedPocState
): SharedPocState {
  const current = getSharedStoreState();
  const next = updater(current);
  saveSharedStoreState(next);
  return next;
}

export function resetSharedStoreState(): SharedPocState {
  const fresh = createInitialSharedPocState();
  saveSharedStoreState(fresh);
  return fresh;
}

export function subscribeSharedStore(onChange: () => void): () => void {
  if (!isBrowser()) return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SHARED_POC_STORAGE_KEY) {
      onChange();
    }
  };

  const handleCustom = () => {
    onChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORE_UPDATED_EVENT, handleCustom);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORE_UPDATED_EVENT, handleCustom);
  };
}
