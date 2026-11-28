import { CustomerAIAssistant } from "@/components/customer/ai-assistant/CustomerAIAssistant";
import { CustomerPageHeader } from "@/components/customer/common/CustomerUI";

export default function CustomerAssistantPage() {
  return (
    <div className="space-y-5">
      <CustomerPageHeader
        eyebrow="Interactive AI Concierge"
        title="AI Food Assistant"
        description="Chat or use browser voice commands to search dishes, discover pairings, explore festivals, or stage cart items with confirmation."
      />
      <CustomerAIAssistant />
    </div>
  );
}
