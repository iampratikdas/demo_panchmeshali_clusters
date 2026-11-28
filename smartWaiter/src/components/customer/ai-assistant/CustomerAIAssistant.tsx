"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShoppingCart,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { DietaryDot } from "@/components/customer/common/CustomerUI";
import { useCustomer } from "@/components/providers/CustomerProvider";
import { formatCurrencyPaise } from "@/lib/mock/shared-store";
import {
  getCustomerAIService,
  isVoiceInputSupported,
  isVoiceOutputSupported,
  speakTextOutLoud,
} from "@/lib/services/customer-ai-service";
import type { AIConversationMessage } from "@/types/customer";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const SUGGESTION_CHIPS = [
  "Recommend spicy vegetarian dishes under ₹350",
  "What is trending right now?",
  "Any active festivals or events?",
  "Add Paneer Tikka to cart",
  "What goes well with Chicken Biryani?",
  "Check my active order status",
];

export function CustomerAIAssistant({
  compact = false,
}: {
  compact?: boolean;
}) {
  const aiService = useMemo(() => getCustomerAIService(), []);
  const { selectedBranchId, selectedBranch, refreshCustomerData } =
    useCustomer();

  const [messages, setMessages] = useState<AIConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isConfirmingId, setIsConfirmingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const [voiceInputAvailable, setVoiceInputAvailable] = useState(false);
  const [voiceOutputAvailable, setVoiceOutputAvailable] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      const history = await aiService.getHistory();
      if (!active) return;
      setMessages(history);
      setVoiceInputAvailable(isVoiceInputSupported());
      setVoiceOutputAvailable(isVoiceOutputSupported());
    });
    return () => {
      active = false;
    };
  }, [aiService]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSend = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || isSending) return;

    setInput("");
    setIsSending(true);
    setVoiceNotice(null);

    try {
      const updated = await aiService.sendMessage(selectedBranchId, prompt);
      setMessages(updated);
      const last = updated[updated.length - 1];
      if (voiceOutputEnabled && last && last.role === "assistant") {
        speakTextOutLoud(last.content);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleConfirmAction = async (messageId: string) => {
    setIsConfirmingId(messageId);
    try {
      const updated = await aiService.confirmPendingAction(
        selectedBranchId,
        messageId
      );
      setMessages(updated);
      await refreshCustomerData();
    } finally {
      setIsConfirmingId(null);
    }
  };

  const handleReset = async () => {
    const fresh = await aiService.clearHistory();
    setMessages(fresh);
  };

  const toggleVoiceInput = () => {
    if (!voiceInputAvailable) {
      setVoiceNotice(
        "Voice recognition is not supported in this browser. Type your question below instead."
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
      };
      const RecognitionCtor =
        win.SpeechRecognition ?? win.webkitSpeechRecognition;
      if (!RecognitionCtor) return;

      const recognition = new RecognitionCtor();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? "";
        if (transcript.trim()) {
          setInput(transcript);
          void handleSend(transcript);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNotice(
          "Could not capture audio. Please type your message or check microphone permissions."
        );
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      setVoiceNotice("Listening... speak your food request.");
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice("Unable to start browser voice recognition.");
    }
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] ${
        compact ? "h-[520px]" : "h-[calc(100vh-14rem)] min-h-[540px]"
      }`}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sw-border)] bg-[var(--sw-surface)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-orange-500/15 text-amber-orange-500">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-serif text-sm font-bold text-[var(--sw-text)]">
                Smart Waiter AI Guide
              </p>
              <span className="rounded-full border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sw-gold)]">
                Demo AI
              </span>
            </div>
            <p className="text-[11px] text-[var(--sw-text-muted)]">
              Branch-aware menu, pairings &amp; order assistant (
              {selectedBranch?.name ?? "Active Branch"})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVoiceOutputEnabled((v) => !v)}
            disabled={!voiceOutputAvailable}
            title={
              voiceOutputAvailable
                ? "Toggle voice replies"
                : "Speech synthesis not supported in this browser"
            }
            className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              voiceOutputEnabled
                ? "border-amber-orange-500 bg-amber-orange-500/15 text-amber-orange-500"
                : "border-[var(--sw-border)] text-[var(--sw-text-secondary)]"
            }`}
          >
            {voiceOutputEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Voice Reply</span>
          </button>

          <button
            type="button"
            onClick={() => void handleReset()}
            title="Reset conversation"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--sw-border)] px-2 text-[11px] font-semibold text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Suggestion Chips */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--sw-border)] bg-[var(--sw-surface)]/50 px-4 py-2">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => void handleSend(chip)}
            className="shrink-0 cursor-pointer rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--sw-text-secondary)] transition-colors hover:border-amber-orange-500/60 hover:text-[var(--sw-text)]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[78%] ${
                  isUser
                    ? "bg-amber-orange-500 font-medium text-charcoal-950"
                    : "border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text)]"
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>

                {msg.toolsUsed && msg.toolsUsed.length > 0 && !isUser && (
                  <div className="mt-2 flex flex-wrap gap-1 border-t border-[var(--sw-border)] pt-2">
                    {msg.toolsUsed.map((tool) => (
                      <span
                        key={tool}
                        className="rounded bg-[var(--sw-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--sw-text-muted)]"
                      >
                        tool:{tool}
                      </span>
                    ))}
                  </div>
                )}

                {/* Recommended dishes inside assistant bubble */}
                {msg.recommendedFoods && msg.recommendedFoods.length > 0 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {msg.recommendedFoods.map((food) => (
                      <Link
                        key={food.id}
                        href={`/customer/menu/${food.id}`}
                        className="flex items-center gap-2.5 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-2 transition-colors hover:border-amber-orange-500/50"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={food.image}
                          alt={food.name}
                          className="h-11 w-11 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <DietaryDot dietary={food.dietary} />
                            <p className="truncate text-xs font-semibold text-[var(--sw-text)]">
                              {food.name}
                            </p>
                          </div>
                          <p className="font-mono text-xs font-bold text-amber-orange-500">
                            {formatCurrencyPaise(food.pricePaise)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Explicit Confirmation Gate for Cart Mutations */}
                {msg.pendingAction && (
                  <div className="mt-3 rounded-xl border border-[var(--sw-border-gold)] bg-[var(--sw-gold-soft)] p-3">
                    <p className="text-xs font-semibold text-[var(--sw-gold)]">
                      Confirmation Required
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--sw-text)]">
                      {msg.pendingAction.label}
                    </p>
                    {msg.pendingAction.confirmed ? (
                      <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Added to your cart!{" "}
                        <Link
                          href="/customer/cart"
                          className="underline hover:text-emerald-400"
                        >
                          View Cart
                        </Link>
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={isConfirmingId === msg.id}
                        onClick={() => void handleConfirmAction(msg.id)}
                        className="mt-2 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-amber-orange-500 px-3 text-xs font-bold text-charcoal-950 hover:bg-amber-orange-400 disabled:opacity-60"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>
                          {isConfirmingId === msg.id
                            ? "Adding..."
                            : "Confirm Add to Cart"}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              <span className="mt-1 px-1 text-[10px] text-[var(--sw-text-muted)]">
                {new Date(msg.timestamp).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2 text-xs text-[var(--sw-text-muted)]">
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-amber-orange-500" />
            <span>Checking branch menu and orders...</span>
          </div>
        )}
      </div>

      {/* Input Composer */}
      <div className="border-t border-[var(--sw-border)] bg-[var(--sw-surface)] p-3">
        {voiceNotice && (
          <p className="mb-2 text-[11px] font-medium text-amber-orange-500">
            {voiceNotice}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={isListening ? "Stop voice input" : "Start voice input"}
            title={
              voiceInputAvailable
                ? "Speak your dish query"
                : "Voice recognition unavailable in this browser"
            }
            className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
              isListening
                ? "border-rose-500 bg-rose-500/15 text-rose-500"
                : "border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)]"
            }`}
          >
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about dishes, veg options, prices, pairings, or order status..."
            className="min-h-10 flex-1 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] px-3 text-sm text-[var(--sw-text)] placeholder:text-[var(--sw-text-muted)] focus:border-amber-orange-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message to AI assistant"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-amber-orange-500 text-charcoal-950 transition-colors hover:bg-amber-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
