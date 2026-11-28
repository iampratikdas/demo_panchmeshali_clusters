import { apiClient } from "@/lib/api/api";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { appConfig } from "@/lib/config/env";
import { INITIAL_CUSTOMER_ADDONS } from "@/lib/mock/customer-data";
import {
  getSharedStoreState,
  updateSharedStoreState,
} from "@/lib/mock/shared-store";
import { getCustomerService } from "@/lib/services/customer-service";
import type {
  AIConversationMessage,
  AIPendingAction,
  AIToolName,
  CustomerFoodItem,
} from "@/types/customer";

export interface CustomerAIService {
  getHistory(): Promise<AIConversationMessage[]>;
  sendMessage(
    branchId: string,
    messageText: string
  ): Promise<AIConversationMessage[]>;
  confirmPendingAction(
    branchId: string,
    messageId: string
  ): Promise<AIConversationMessage[]>;
  clearHistory(): Promise<AIConversationMessage[]>;
}

/**
 * Browser Web Speech API capability check & synthesis helper.
 */
export function isVoiceInputSupported(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

export function isVoiceOutputSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "speechSynthesis" in window;
}

export function speakTextOutLoud(text: string): void {
  if (!isVoiceOutputSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors cleanly
  }
}

class MockCustomerAIService implements CustomerAIService {
  private customerService = getCustomerService();

  async getHistory(): Promise<AIConversationMessage[]> {
    return getSharedStoreState().aiConversations;
  }

  async clearHistory(): Promise<AIConversationMessage[]> {
    const resetMsg: AIConversationMessage = {
      id: `ai_msg_${Date.now()}`,
      role: "assistant",
      content:
        "Started a fresh conversation. Ask me for dish recommendations, budget picks, pairings, active festival specials, or your order status!",
      timestamp: new Date().toISOString(),
      toolsUsed: ["get_recommendations"],
    };
    updateSharedStoreState((s) => ({
      ...s,
      aiConversations: [resetMsg],
    }));
    return [resetMsg];
  }

  async sendMessage(
    branchId: string,
    messageText: string
  ): Promise<AIConversationMessage[]> {
    const trimmed = messageText.trim();
    if (!trimmed) return this.getHistory();

    const userMsg: AIConversationMessage = {
      id: `usr_msg_${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    await new Promise((resolve) => setTimeout(resolve, 420));

    const menu = await this.customerService.getMenuItems(branchId);
    const events = await this.customerService.getEvents(branchId);
    const orders = await this.customerService.listOrders(branchId);
    const profile = await this.customerService.getProfile();
    const q = trimmed.toLowerCase();

    let replyText = "";
    let recommendedFoods: CustomerFoodItem[] | undefined;
    let pendingAction: AIPendingAction | undefined;
    const toolsUsed: AIToolName[] = [];

    // 1. Order status lookup tool
    if (q.includes("status") || q.includes("my order") || q.includes("track")) {
      toolsUsed.push("get_active_order_status");
      const active = orders.find(
        (o) =>
          o.status !== "Completed" &&
          o.status !== "Cancelled"
      );
      if (active) {
        replyText = `Your order #${active.id} (${active.tableNumber}) is currently "${active.status}". Total payable is ₹${Math.round(active.totalPaise / 100)}.`;
      } else {
        replyText =
          "You don't have an active order in progress at this branch right now. Would you like me to recommend something from today's menu?";
      }
    }
    // 2. Controlled Add to Cart tool (requires explicit confirmation)
    else if (
      (q.includes("add") || q.includes("order")) &&
      (q.includes("cart") || q.includes("biryani") || q.includes("pizza") || q.includes("paneer") || q.includes("pasta"))
    ) {
      toolsUsed.push("search_food", "add_to_cart");
      const matchedItems: {
        foodItemId: string;
        name: string;
        quantity: number;
      }[] = [];

      for (const dish of menu) {
        const keywords = dish.name.toLowerCase().split(" ");
        if (keywords.some((kw) => kw.length > 3 && q.includes(kw))) {
          matchedItems.push({
            foodItemId: dish.id,
            name: dish.name,
            quantity: 1,
          });
        }
      }

      if (matchedItems.length > 0) {
        pendingAction = {
          id: `act_ai_${Date.now()}`,
          tool: "add_to_cart",
          label: `Add ${matchedItems.map((m) => `${m.quantity}× ${m.name}`).join(" & ")} to Cart`,
          items: matchedItems,
          confirmed: false,
        };
        replyText = `I found ${matchedItems.map((m) => m.name).join(" and ")} available at your branch. Please confirm below before I update your cart.`;
        recommendedFoods = menu.filter((d) =>
          matchedItems.some((m) => m.foodItemId === d.id)
        );
      } else {
        replyText =
          "I couldn't match an available dish name at this branch. Try asking for Chicken Biryani, Paneer Tikka, Margherita Pizza, or Alfredo Pasta.";
      }
    }
    // 3. Pairing / goes well with
    else if (q.includes("goes well") || q.includes("pair") || q.includes("with ")) {
      toolsUsed.push("get_recommendations");
      const targetAddons = INITIAL_CUSTOMER_ADDONS.slice(0, 3);
      replyText = `Guests frequently pair main dishes with ${targetAddons.map((a) => `${a.name} (₹${Math.round(a.pricePaise / 100)})`).join(", ")}. Here are top complementary dishes available now:`;
      recommendedFoods = menu.slice(0, 3);
    }
    // 4. Active events & festival queries
    else if (q.includes("festival") || q.includes("event") || q.includes("special")) {
      toolsUsed.push("get_active_events");
      const activeEvents = events.filter(
        (e) => e.event.effectiveStatus === "Active"
      );
      if (activeEvents.length > 0) {
        const ev = activeEvents[0];
        replyText = `${ev.event.name} is currently active at this branch! Highlights include ${ev.items.slice(0, 3).map((i) => i.name).join(", ")}.`;
        recommendedFoods = ev.items.slice(0, 3);
      } else {
        replyText =
          "There are no active food festivals at this branch today, though our chef's signature main menu is open for ordering.";
      }
    }
    // 5. Price ceiling / vegetarian / spicy filter
    else {
      toolsUsed.push("search_food", "get_recommendations");
      let filtered = [...menu];

      const priceMatch = q.match(/under\s*₹?\s*(\d+)/);
      if (priceMatch) {
        const maxRupees = Number(priceMatch[1]);
        filtered = filtered.filter((d) => d.pricePaise <= maxRupees * 100);
      }

      if (q.includes("veg") && !q.includes("non-veg")) {
        filtered = filtered.filter((d) => d.dietary === "veg");
      } else if (q.includes("non-veg")) {
        filtered = filtered.filter((d) => d.dietary === "non-veg");
      } else if (profile.dietaryPreference === "veg") {
        filtered = filtered.filter((d) => d.dietary === "veg");
      }

      if (q.includes("spicy") && !q.includes("not spicy")) {
        filtered = filtered.filter(
          (d) => d.spiceLevel === "Medium" || d.spiceLevel === "Rich" || d.spiceLevel === "Hot"
        );
      } else if (q.includes("mild")) {
        filtered = filtered.filter((d) => d.spiceLevel === "Mild");
      }

      if (filtered.length > 0) {
        recommendedFoods = filtered.slice(0, 3);
        replyText = `Here are ${recommendedFoods.length} matching dishes available at your branch right now. Note: please verify ingredients if you have specific allergies.`;
      } else {
        recommendedFoods = menu.slice(0, 2);
        replyText =
          "I couldn't find an exact match for every constraint at this branch, so here are our highest-rated available dishes instead:";
      }
    }

    const assistantMsg: AIConversationMessage = {
      id: `ai_msg_${Date.now() + 1}`,
      role: "assistant",
      content: replyText,
      timestamp: new Date().toISOString(),
      recommendedFoods,
      pendingAction,
      toolsUsed,
    };

    const next = updateSharedStoreState((s) => ({
      ...s,
      aiConversations: [...s.aiConversations, userMsg, assistantMsg],
    }));

    return next.aiConversations;
  }

  async confirmPendingAction(
    branchId: string,
    messageId: string
  ): Promise<AIConversationMessage[]> {
    const state = getSharedStoreState();
    const target = state.aiConversations.find((m) => m.id === messageId);
    if (!target?.pendingAction || target.pendingAction.confirmed) {
      return state.aiConversations;
    }

    for (const item of target.pendingAction.items) {
      await this.customerService.addToCart({
        branchId,
        foodItemId: item.foodItemId,
        quantity: item.quantity,
      });
    }

    const confirmationMsg: AIConversationMessage = {
      id: `ai_conf_${Date.now()}`,
      role: "assistant",
      content: `Confirmed! Added ${target.pendingAction.items.map((i) => `${i.quantity}× ${i.name}`).join(" and ")} to your cart.`,
      timestamp: new Date().toISOString(),
      toolsUsed: ["get_cart"],
    };

    const next = updateSharedStoreState((s) => ({
      ...s,
      aiConversations: [
        ...s.aiConversations.map((m) =>
          m.id === messageId && m.pendingAction
            ? { ...m, pendingAction: { ...m.pendingAction, confirmed: true } }
            : m
        ),
        confirmationMsg,
      ],
    }));

    return next.aiConversations;
  }
}

class ApiCustomerAIService implements CustomerAIService {
  async getHistory(): Promise<AIConversationMessage[]> {
    const res = await apiClient.get<AIConversationMessage[]>(
      API_ENDPOINTS.customer.ai.conversations
    );
    return res.data;
  }

  async clearHistory(): Promise<AIConversationMessage[]> {
    return [];
  }

  async sendMessage(
    branchId: string,
    messageText: string
  ): Promise<AIConversationMessage[]> {
    const res = await apiClient.post<AIConversationMessage[]>(
      API_ENDPOINTS.customer.ai.chat,
      { branchId, message: messageText }
    );
    return res.data;
  }

  async confirmPendingAction(
    branchId: string,
    messageId: string
  ): Promise<AIConversationMessage[]> {
    const res = await apiClient.post<AIConversationMessage[]>(
      API_ENDPOINTS.customer.ai.chat,
      { branchId, confirmMessageId: messageId }
    );
    return res.data;
  }
}

let cachedAIService: CustomerAIService | null = null;

export function getCustomerAIService(): CustomerAIService {
  if (!cachedAIService) {
    cachedAIService =
      appConfig.authMode === "api"
        ? new ApiCustomerAIService()
        : new MockCustomerAIService();
  }
  return cachedAIService;
}
