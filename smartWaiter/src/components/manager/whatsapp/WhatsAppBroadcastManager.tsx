"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCheck,
  MessageSquareShare,
  Save,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  ConfirmActionModal,
  ManagerPageHeader,
  ManagerStatCard,
  ManagerStatusBadge,
} from "@/components/manager/common/ManagerUI";
import { useBranch } from "@/components/manager/providers/BranchProvider";
import { Button } from "@/components/ui/Button";
import { WHATSAPP_TEMPLATES } from "@/lib/mock/manager-data";
import { subscribeSharedStore } from "@/lib/mock/shared-store";
import {
  getManagerService,
  ManagerDomainError,
  SUPPORTED_WHATSAPP_PLACEHOLDERS,
} from "@/lib/services/manager-service";
import type {
  RestaurantEvent,
  WhatsAppAudience,
  WhatsAppAudienceSegment,
  WhatsAppCampaign,
  WhatsAppCampaignType,
} from "@/types/manager";

export function WhatsAppBroadcastManager() {
  const managerService = useMemo(() => getManagerService(), []);
  const { selectedBranchId } = useBranch();
  const [campaigns, setCampaigns] = useState<WhatsAppCampaign[]>([]);
  const [audiences, setAudiences] = useState<WhatsAppAudience[]>([]);
  const [events, setEvents] = useState<RestaurantEvent[]>([]);
  const [sampleCustomerName, setSampleCustomerName] = useState("Arjun Sharma");
  const [restaurantName, setRestaurantName] = useState("The Urban Kitchen");

  // Composer State
  const [campaignName, setCampaignName] = useState(
    "Bengali Food Festival Weekend Invite"
  );
  const [campaignType, setCampaignType] =
    useState<WhatsAppCampaignType>("Food Festival");
  const [audienceSegment, setAudienceSegment] =
    useState<WhatsAppAudienceSegment>("all-opted-in");
  const [linkedEventId, setLinkedEventId] = useState("evt_bengali_fest");
  const [promotionalOffer, setPromotionalOffer] = useState(
    "10% off Festival Platters"
  );
  const [scheduledFor, setScheduledFor] = useState("2026-11-29T11:00");
  const [messageContent, setMessageContent] = useState(
    WHATSAPP_TEMPLATES[0].body
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simulateTarget, setSimulateTarget] =
    useState<WhatsAppCampaign | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const loadWhatsApp = useCallback(async () => {
    if (!selectedBranchId) return;
    const res = await managerService.listWhatsAppState(selectedBranchId);
    setCampaigns(res.campaigns);
    setAudiences(res.audiences);
    setEvents(res.events);
    setSampleCustomerName(res.sampleCustomerName);
    setRestaurantName(res.restaurantName);
    setLinkedEventId((prev) =>
      res.events.some((e) => e.id === prev) ? prev : res.events[0]?.id ?? ""
    );
  }, [managerService, selectedBranchId]);

  useEffect(() => {
    void Promise.resolve().then(loadWhatsApp);
    return subscribeSharedStore(() => {
      void loadWhatsApp();
    });
  }, [loadWhatsApp]);

  const activeAudience =
    audiences.find((a) => a.segment === audienceSegment) ?? audiences[0];
  const allOptedInAudience = audiences.find(
    (a) => a.segment === "all-opted-in"
  );
  const invalidPlaceholders = managerService.validateWhatsAppPlaceholders(
    messageContent
  );

  const linkedEvent = events.find((e) => e.id === linkedEventId);

  const renderedPreview = useMemo(() => {
    return messageContent
      .replaceAll("{{customer_name}}", sampleCustomerName)
      .replaceAll("{{restaurant_name}}", restaurantName)
      .replaceAll(
        "{{event_name}}",
        linkedEvent?.name || "Weekend Special Menu"
      )
      .replaceAll(
        "{{discount}}",
        promotionalOffer.trim() || "exclusive member perks"
      )
      .replaceAll("{{event_date}}", linkedEvent?.startDate || "this weekend");
  }, [
    messageContent,
    sampleCustomerName,
    restaurantName,
    linkedEvent,
    promotionalOffer,
  ]);

  const handleSave = async (targetStatus: "Draft" | "Scheduled") => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    setFeedback(null);
    try {
      const saved = await managerService.saveWhatsAppCampaign(
        selectedBranchId,
        {
          name: campaignName,
          campaignType,
          audienceSegment,
          messageContent,
          linkedEventId: linkedEventId || undefined,
          promotionalOffer,
          scheduledFor: targetStatus === "Scheduled" ? scheduledFor : undefined,
        },
        targetStatus
      );
      setFeedback(
        `Campaign "${saved.name}" saved as ${saved.status} (${saved.recipientCount} opted-in recipients).`
      );
      await loadWhatsApp();
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handlePrepareAndSimulate = async () => {
    if (!selectedBranchId) return;
    setErrorMsg(null);
    setFeedback(null);
    try {
      const draft = await managerService.saveWhatsAppCampaign(
        selectedBranchId,
        {
          name: campaignName,
          campaignType,
          audienceSegment,
          messageContent,
          linkedEventId: linkedEventId || undefined,
          promotionalOffer,
        },
        "Draft"
      );
      setSimulateTarget(draft);
    } catch (err) {
      if (err instanceof ManagerDomainError) {
        setErrorMsg(err.message);
      }
    }
  };

  const handleConfirmSimulateSend = async () => {
    if (!simulateTarget || !selectedBranchId) return;
    setIsSimulating(true);
    try {
      const sent = await managerService.simulateSendCampaign(
        selectedBranchId,
        simulateTarget.id
      );
      setSimulateTarget(null);
      setFeedback(
        `Demo Broadcast Complete: "${sent.name}" simulated delivery to ${sent.deliveredCount}/${sent.recipientCount} opted-in customers (0 failures).`
      );
      await loadWhatsApp();
    } finally {
      setIsSimulating(false);
    }
  };

  const draftsCount = campaigns.filter((c) => c.status === "Draft").length;
  const scheduledCount = campaigns.filter(
    (c) => c.status === "Scheduled"
  ).length;
  const sentCount = campaigns.filter(
    (c) => c.status === "Simulated Sent"
  ).length;

  return (
    <div className="space-y-6">
      <ManagerPageHeader
        eyebrow="Customer Engagement"
        badge="Demo Mode · No Real Messages Sent"
        title="WhatsApp Customer Broadcast"
        subtitle="Compose festival and offer broadcasts for opted-in guests. Opted-out customers are strictly excluded."
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ManagerStatCard
          label="Opted-In Customers"
          value={allOptedInAudience?.eligibleCount ?? 0}
          subtext={`${allOptedInAudience?.excludedOptOutCount ?? 0} opted-out excluded`}
          icon={ShieldCheck}
          tone="emerald"
        />
        <ManagerStatCard
          label="Estimated Audience"
          value={activeAudience?.eligibleCount ?? 0}
          subtext={activeAudience?.label ?? "Selected segment"}
          icon={Users}
          tone="orange"
        />
        <ManagerStatCard
          label="Draft / Scheduled"
          value={`${draftsCount} / ${scheduledCount}`}
          subtext="Prepared campaigns"
          icon={CalendarClock}
          tone="gold"
        />
        <ManagerStatCard
          label="Simulated Campaigns"
          value={sentCount}
          subtext="Demo dispatch logs"
          icon={CheckCheck}
          tone="neutral"
        />
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-400 sm:text-sm"
        >
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm"
        >
          {errorMsg}
        </div>
      )}

      {/* Composer + WhatsApp Preview Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[var(--sw-text)]">
              Message Composer
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {WHATSAPP_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setCampaignType(tpl.campaignType);
                    setMessageContent(tpl.body);
                  }}
                  className="rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--sw-text-secondary)] hover:border-[var(--sw-border-gold)] cursor-pointer"
                >
                  Use: {tpl.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Campaign Name *
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Campaign Type
              </label>
              <select
                value={campaignType}
                onChange={(e) =>
                  setCampaignType(e.target.value as WhatsAppCampaignType)
                }
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              >
                <option value="Food Festival">Food Festival</option>
                <option value="Weekend Special">Weekend Special</option>
                <option value="New Dish Arrival">New Dish Arrival</option>
                <option value="Special Discount">Special Discount</option>
                <option value="Seasonal Offer">Seasonal Offer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Target Audience (Consent-Filtered)
              </label>
              <select
                value={audienceSegment}
                onChange={(e) =>
                  setAudienceSegment(e.target.value as WhatsAppAudienceSegment)
                }
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              >
                {audiences.map((aud) => (
                  <option key={aud.segment} value={aud.segment}>
                    {aud.label} ({aud.eligibleCount} eligible)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Linked Event (Optional)
              </label>
              <select
                value={linkedEventId}
                onChange={(e) => setLinkedEventId(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              >
                <option value="">None</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name} ({ev.status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Promotional Offer (Optional)
              </label>
              <input
                type="text"
                value={promotionalOffer}
                onChange={(e) => setPromotionalOffer(e.target.value)}
                placeholder="e.g. 15% off Weekend Platters"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Schedule Date &amp; Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 text-sm text-[var(--sw-text)]"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-secondary)]">
                Message Content
              </label>
              <span className="font-mono text-[11px] text-[var(--sw-text-muted)]">
                {messageContent.length} chars
              </span>
            </div>

            <textarea
              rows={7}
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5 text-sm leading-relaxed text-[var(--sw-text)] focus:border-amber-orange-500 focus:outline-none"
            />

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--sw-text-muted)]">
                Placeholders:
              </span>
              {SUPPORTED_WHATSAPP_PLACEHOLDERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setMessageContent((prev) => `${prev} {{${key}}}`)
                  }
                  className="rounded-md border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2 py-0.5 font-mono text-[11px] text-amber-orange-500 hover:border-amber-orange-500 cursor-pointer"
                >
                  {`{{${key}}}`}
                </button>
              ))}
            </div>

            {invalidPlaceholders.length > 0 && (
              <p
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Unsupported placeholder(s):{" "}
                {invalidPlaceholders.map((p) => `{{${p}}}`).join(", ")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-[var(--sw-border)] pt-4">
            <Button
              variant="secondary"
              size="md"
              onClick={() => handleSave("Draft")}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Save as Draft</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => handleSave("Scheduled")}
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Schedule Campaign</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handlePrepareAndSimulate}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Simulate Send (Demo)</span>
            </Button>
          </div>
        </section>

        {/* Right: WhatsApp Chat Preview */}
        <section className="space-y-4 rounded-2xl border border-[var(--sw-border-gold)] bg-[var(--sw-surface-elevated)] p-5 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareShare
                className="h-4 w-4 text-emerald-500"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold text-[var(--sw-text)]">
                WhatsApp Message Preview
              </h2>
            </div>
            <ManagerStatusBadge label="Demo Mode" tone="gold" />
          </div>

          <div className="overflow-hidden rounded-3xl border border-[var(--sw-border)] bg-charcoal-950 shadow-inner">
            {/* Mock WhatsApp Header */}
            <div className="flex items-center justify-between bg-[#1f2c34] px-4 py-3 text-cream-50">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-orange-500 text-xs font-bold">
                  UK
                </span>
                <div>
                  <p className="text-xs font-semibold">{restaurantName}</p>
                  <p className="text-[10px] text-emerald-400">
                    Verified Business Preview
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-cream-300/75">Demo</span>
            </div>

            {/* Message Bubble */}
            <div className="space-y-3 bg-[#0b141a] p-4">
              <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-[#202c33] px-4 py-3 text-xs leading-relaxed text-[#e9edef] shadow-sm whitespace-pre-wrap">
                {renderedPreview}
                <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-[#8696a0]">
                  <span>1:45 PM</span>
                  <CheckCheck className="h-3 w-3 text-sky-400" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-3.5 text-xs text-[var(--sw-text-muted)]">
            <p className="font-semibold text-[var(--sw-text)]">
              Consent &amp; Audience Summary
            </p>
            <p className="mt-1">
              Selected segment:{" "}
              <strong className="text-[var(--sw-text-secondary)]">
                {activeAudience?.label}
              </strong>{" "}
              ({activeAudience?.eligibleCount ?? 0} opted-in recipients).
            </p>
            {activeAudience &&
              activeAudience.sampleRecipientNames.length > 0 && (
                <p className="mt-1">
                  Sample recipients:{" "}
                  {activeAudience.sampleRecipientNames.join(", ")}
                </p>
              )}
          </div>
        </section>
      </div>

      {/* Campaign History */}
      <section className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] p-5">
        <h2 className="text-base font-semibold text-[var(--sw-text)]">
          Campaign History ({campaigns.length})
        </h2>
        <div className="mt-4 space-y-3">
          {campaigns.map((cmp) => (
            <div
              key={cmp.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--sw-text)]">
                    {cmp.name}
                  </p>
                  <ManagerStatusBadge
                    label={cmp.status}
                    tone={
                      cmp.status === "Simulated Sent"
                        ? "success"
                        : cmp.status === "Scheduled"
                          ? "gold"
                          : "neutral"
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--sw-text-muted)]">
                  {cmp.campaignType} · Audience: {cmp.recipientCount} opted-in ·{" "}
                  {cmp.status === "Simulated Sent"
                    ? `Delivered: ${cmp.deliveredCount}, Failed: ${cmp.failedCount}`
                    : cmp.scheduledFor
                      ? `Scheduled for ${cmp.scheduledFor}`
                      : "Saved draft"}
                </p>
              </div>

              {cmp.status !== "Simulated Sent" && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setSimulateTarget(cmp)}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Simulate Send</span>
                </Button>
              )}
            </div>
          ))}
        </div>
      </section>

      <ConfirmActionModal
        isOpen={Boolean(simulateTarget)}
        title="Simulate WhatsApp Broadcast?"
        message={
          simulateTarget
            ? `Demo Mode: Simulate sending "${simulateTarget.name}" to ${simulateTarget.recipientCount} opted-in customer(s)? No real WhatsApp messages or external API calls will be made.`
            : ""
        }
        confirmLabel="Run Demo Simulation"
        isBusy={isSimulating}
        onConfirm={handleConfirmSimulateSend}
        onCancel={() => setSimulateTarget(null)}
      />
    </div>
  );
}
