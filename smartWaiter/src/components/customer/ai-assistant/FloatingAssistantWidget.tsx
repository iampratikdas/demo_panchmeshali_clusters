"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { CustomerAIAssistant } from "@/components/customer/ai-assistant/CustomerAIAssistant";

export function FloatingAssistantWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Avoid duplicate widget on the dedicated /customer/assistant page
  if (pathname === "/customer/assistant") {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle AI Food Assistant"
        className="fixed bottom-20 right-4 z-40 flex h-12 cursor-pointer items-center gap-2 rounded-full bg-amber-orange-500 px-4 text-xs font-bold text-charcoal-950 shadow-xl transition-transform hover:scale-105 lg:bottom-6 lg:right-6"
      >
        {isOpen ? (
          <>
            <X className="h-4 w-4" />
            <span>Close AI</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            <span>Ask AI Guide</span>
          </>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            className="fixed bottom-36 right-3 z-40 w-[calc(100vw-1.5rem)] max-w-md shadow-2xl lg:bottom-20 lg:right-6"
          >
            <CustomerAIAssistant compact />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
