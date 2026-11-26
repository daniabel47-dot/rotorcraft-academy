"use client";

import React, { useState, useEffect } from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { AdminNotificationManager } from "@/lib/adminNotifications";
import { UserProfile } from "@/types";
import { 
  Building2, 
  Clock, 
  Send, 
  CreditCard, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  X, 
  Check, 
  Sparkles,
  Zap,
  Calendar,
  User,
  ArrowRight
} from "lucide-react";

export interface ContactAtoModalOptions {
  mode?: "REQUEST" | "SELF_CHECKOUT";
}

export function openContactAtoModal(options?: ContactAtoModalOptions) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("rotorcraft_open_contact_ato", { detail: options || {} }));
  }
}

interface ExtensionPeriod {
  id: string;
  days: number;
  label: string;
  priceFormatted: string;
  description: string;
  recommended?: boolean;
}

const EXTENSION_PERIODS: ExtensionPeriod[] = [
  {
    id: "ext_30d",
    days: 30,
    label: "1 Month (+30 Days)",
    priceFormatted: "R 450",
    description: "Short-term revision block & immediate SACAA mock exam retakes.",
  },
  {
    id: "ext_90d",
    days: 90,
    label: "3 Months (+90 Days)",
    priceFormatted: "R 950",
    description: "Quarterly theory extension for dual rotary flight training blocks.",
    recommended: true,
  },
  {
    id: "ext_180d",
    days: 180,
    label: "6 Months (+180 Days)",
    priceFormatted: "R 1,450",
    description: "Standard semester ground school pass with unlimited mock simulations.",
  },
  {
    id: "ext_365d",
    days: 365,
    label: "12 Months (+365 Days)",
    priceFormatted: "R 2,250",
    description: "Comprehensive 1-year ground school access with regulatory CAR updates.",
  },
];

const QUICK_REASONS = [
  "Preparing for upcoming SACAA sitting next month",
  "Completing dual flight hours and need continuous theory access",
  "Retaking specific theoretical subjects (POF, ATG, Flight Planning)",
  "Temporary delay with medical renewal / flight scheduling",
];

interface ContactAtoModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  initialMode?: "REQUEST" | "SELF_CHECKOUT";
}

export function ContactAtoModal({
  isOpen: propsIsOpen,
  onClose: propsOnClose,
  initialMode = "REQUEST",
}: ContactAtoModalProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = propsIsOpen !== undefined ? propsIsOpen : internalIsOpen;

  const handleClose = () => {
    if (propsOnClose) {
      propsOnClose();
    } else {
      setInternalIsOpen(false);
    }
    setStep("FORM");
    setErrorMessage(null);
  };

  const [activeTab, setActiveTab] = useState<"REQUEST" | "SELF_CHECKOUT">(initialMode);
  const [selectedPeriod, setSelectedPeriod] = useState<ExtensionPeriod>(EXTENSION_PERIODS[1]); // 3 Months default
  const [reason, setReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "EFT" | "OZOW">("CARD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [step, setStep] = useState<"FORM" | "SUCCESS">("FORM");
  const [successMessage, setSuccessMessage] = useState("");

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());
  const daysRemaining = ProfileManager.getDaysRemaining(profile);

  // Sync profile on changes
  useEffect(() => {
    const handleProfileSync = () => {
      setProfile(ProfileManager.getProfile());
    };
    window.addEventListener("rotorcraft_profile_updated", handleProfileSync);
    window.addEventListener("rotorcraft_users_updated", handleProfileSync);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", handleProfileSync);
      window.removeEventListener("rotorcraft_users_updated", handleProfileSync);
    };
  }, []);

  // Listen to global open event
  useEffect(() => {
    const handleGlobalOpen = (e: any) => {
      const detail: ContactAtoModalOptions = e.detail || {};
      if (detail.mode) {
        setActiveTab(detail.mode);
      }
      setStep("FORM");
      setErrorMessage(null);
      setInternalIsOpen(true);
    };

    window.addEventListener("rotorcraft_open_contact_ato", handleGlobalOpen);
    return () => window.removeEventListener("rotorcraft_open_contact_ato", handleGlobalOpen);
  }, []);

  // Handle Tab 1: Submit Extension Request to ATO
  const handleSubmitRequestToAto = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!reason.trim()) {
      setErrorMessage("Please type a short reason or select one of the suggested tags to explain the request to your ATO.");
      return;
    }

    setIsSubmitting(true);

    try {
      const flightSchoolName = profile.flightSchool || profile.ato_name || "Pretoria Helicopter Training Academy [ATO 0184]";

      // Flag notification to ATO & Admin
      AdminNotificationManager.addNotification({
        type: "EXTENSION_REQUEST",
        title: `Pass Extension Request: ${profile.name}`,
        message: `Cadet ${profile.name} requested ${selectedPeriod.label}. Reason: "${reason.trim()}"`,
        timestamp: new Date().toISOString(),
        userId: profile.id,
        userName: profile.name,
        userEmail: profile.email,
        requestedPeriod: selectedPeriod.label,
        requestedDays: selectedPeriod.days,
        reason: reason.trim(),
        flightSchool: flightSchoolName,
        ato_id: profile.ato_id,
        isDemo: profile.isDemo,
        status: "PENDING",
      });

      // Dispatch events so ATO and Admin consoles update immediately
      window.dispatchEvent(new Event("rotorcraft_admin_notifications_updated"));

      setSuccessMessage(
        `Extension request flagged directly to your ATO Chief Flight Instructor at ${flightSchoolName}. Your flight school has been notified to approve your ${selectedPeriod.label} extension.`
      );
      setIsSubmitting(false);
      setStep("SUCCESS");
    } catch (err: any) {
      console.error("Failed to submit request:", err);
      setErrorMessage(err?.message || "Failed to submit request. Please try again.");
      setIsSubmitting(false);
    }
  };

  // Handle Tab 2: Direct Self-Checkout License Extension
  const handleExecuteDirectCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    setTimeout(() => {
      try {
        // 1. Extend user access in UserManager
        const updated = UserManager.extendAccess(profile.id, selectedPeriod.days);

        // 2. Resolve any existing pass expired or extension notifications
        AdminNotificationManager.resolvePassExpiredNotification(profile.id);
        AdminNotificationManager.resolveExtensionRequest(profile.id);

        const newDays = updated ? ProfileManager.getDaysRemaining(updated) : daysRemaining + selectedPeriod.days;

        setSuccessMessage(
          `Payment Confirmed! Your SACAA PPL(H) ground school license has been extended by +${selectedPeriod.days} days (${selectedPeriod.label}). You now have ${newDays} days of active access.`
        );
        setIsSubmitting(false);
        setStep("SUCCESS");
      } catch (err: any) {
        console.error("Checkout error:", err);
        setErrorMessage(err?.message || "Failed to process extension payment.");
        setIsSubmitting(false);
      }
    }, 900);
  };

  if (!isOpen) return null;

  const schoolName = profile.flightSchool || profile.ato_name || "Pretoria Helicopter Training Academy [ATO 0184]";

  return (
    <ModalPortal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-2xl">
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Ground School Pass Extension
                </h3>
                <span className="rounded bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300 font-mono">
                  {daysRemaining > 0 ? `${daysRemaining}d Left` : "Expired (0d)"}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Request additional study days from your flight school (ATO) or extend directly
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Navigation Tabs */}
        {step === "FORM" && (
          <div className="px-6 pt-4 pb-2 border-b border-slate-100 dark:border-slate-800 flex gap-2 bg-white dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setActiveTab("REQUEST");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "REQUEST"
                  ? "bg-amber-500 text-indigo-950 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Request Extension from ATO</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("SELF_CHECKOUT");
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "SELF_CHECKOUT"
                  ? "bg-cyan-500 text-indigo-950 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>Extend License Directly</span>
            </button>
          </div>
        )}

        {/* Modal Scroll Content */}
        <div className="overflow-y-auto p-6 flex-1 space-y-5">
          
          {step === "FORM" ? (
            <>
              {/* Cadet Info Summary Banner */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-750 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Enrolled Flight School (ATO)</span>
                  <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-500" />
                    <span>{schoolName}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Cadet Candidate</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {profile.name} <span className="font-mono text-slate-400 text-[11px]">({profile.splNumber || "SACAA-SPL"})</span>
                  </div>
                </div>
              </div>

              {/* Error Notice */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="leading-relaxed">{errorMessage}</div>
                </div>
              )}

              {/* TAB 1: REQUEST EXTENSION FROM ATO */}
              {activeTab === "REQUEST" && (
                <form onSubmit={handleSubmitRequestToAto} className="space-y-4">
                  
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs leading-relaxed">
                    <strong>Chief Flight Instructor Notification:</strong> Submitting this request sends an instant alert to your flight school&apos;s ATO management console with your selected duration and justification so your instructor can grant the extension.
                  </div>

                  {/* Extension Periods Grid */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Select Requested Extension Period *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {EXTENSION_PERIODS.map((period) => {
                        const isSelected = selectedPeriod.id === period.id;
                        return (
                          <div
                            key={period.id}
                            onClick={() => setSelectedPeriod(period)}
                            className={`p-3 rounded-xl border-2 transition-all cursor-pointer relative ${
                              isSelected
                                ? "border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 ring-1 ring-amber-500/20"
                                : "border-slate-200 dark:border-slate-750 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/60"
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="font-bold text-xs text-slate-900 dark:text-white block">
                                  {period.label}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                                  {period.description}
                                </span>
                              </div>
                              <span className="font-mono font-bold text-xs text-indigo-950 dark:text-cyan-400">
                                {period.priceFormatted}
                              </span>
                            </div>
                            {period.recommended && (
                              <span className="absolute -top-2 right-3 px-1.5 py-0.2 rounded bg-amber-500 text-indigo-950 text-[9px] font-extrabold uppercase">
                                Recommended
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reason Textarea */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Reason / Justification to ATO *
                      </label>
                      <span className="text-[10px] text-slate-400">Shown directly to Chief Instructor</span>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g., Preparing for my upcoming SACAA exam sitting next week and require practice test engine access for final revision..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-750 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    />

                    {/* Quick suggestion tags */}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="text-[10px] text-slate-400 self-center mr-1">Suggestions:</span>
                      {QUICK_REASONS.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setReason(q)}
                          className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                        >
                          + {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? "Flagging to ATO..." : "Submit Request to ATO"}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: DIRECT SELF-CHECKOUT */}
              {activeTab === "SELF_CHECKOUT" && (
                <form onSubmit={handleExecuteDirectCheckout} className="space-y-4">
                  
                  <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-cyan-950 dark:text-cyan-200 text-xs leading-relaxed">
                    <strong>Instant Automated Activation:</strong> Extending your license directly bypasses flight school queues. Your account will be credited with additional days immediately upon checkout.
                  </div>

                  {/* Extension Periods Grid */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Select License Extension Duration *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {EXTENSION_PERIODS.map((period) => {
                        const isSelected = selectedPeriod.id === period.id;
                        return (
                          <div
                            key={period.id}
                            onClick={() => setSelectedPeriod(period)}
                            className={`p-3 rounded-xl border-2 transition-all cursor-pointer relative ${
                              isSelected
                                ? "border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/30 ring-1 ring-cyan-500/20"
                                : "border-slate-200 dark:border-slate-750 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/60"
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="font-bold text-xs text-slate-900 dark:text-white block">
                                  {period.label}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                                  {period.description}
                                </span>
                              </div>
                              <span className="font-mono font-bold text-xs text-indigo-950 dark:text-cyan-400">
                                {period.priceFormatted}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Payment Gateway
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("CARD")}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          paymentMethod === "CARD"
                            ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200"
                            : "border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Credit / Debit Card</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("EFT")}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          paymentMethod === "EFT"
                            ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200"
                            : "border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>PayFast Instant EFT</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("OZOW")}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          paymentMethod === "OZOW"
                            ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200"
                            : "border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Ozow Bank Pay</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary & Checkout Button */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Total Due:</span>
                      <span className="text-base font-black text-indigo-950 dark:text-white font-mono">
                        {selectedPeriod.priceFormatted}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? "Processing Payment..." : `Checkout & Extend (+${selectedPeriod.days} Days)`}</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            /* STEP 2: SUCCESS VIEW */
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {activeTab === "REQUEST" ? "Request Submitted to Flight School!" : "License Extended Successfully!"}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 max-w-md mx-auto leading-relaxed">
                  {successMessage}
                </p>
              </div>

              <div className="pt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-850 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                >
                  Done &amp; Return to Dashboard
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </ModalPortal>
  );
}
