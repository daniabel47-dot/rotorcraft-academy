"use client";

import React, { useState } from "react";
import { UserProfile } from "@/types";
import { UserManager } from "@/lib/userManager";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { 
  Building2, 
  ShieldCheck, 
  ShieldAlert, 
  CheckCircle2, 
  X, 
  Info, 
  Check, 
  Lock, 
  Unlock, 
  Eye, 
  EyeOff, 
  AlertCircle,
  Clock,
  Sparkles,
  ArrowRight
} from "lucide-react";

interface SchoolAccessRequestBannerProps {
  student: UserProfile;
  onStatusChange?: (updated: UserProfile) => void;
}

export function SchoolAccessRequestBanner({ student, onStatusChange }: SchoolAccessRequestBannerProps) {
  const [isLearnMoreOpen, setIsLearnMoreOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "denied"; text: string } | null>(null);

  // Only show if there is an active pending request
  if (student.ato_access_status !== "REQUESTED") {
    return null;
  }

  const schoolName = student.ato_access_requested_school || student.flightSchool || student.ato_name || "Your Flight School";
  const requestedBy = student.ato_access_requested_by || "Chief Flight Instructor";

  const handleApprove = () => {
    setIsProcessing(true);
    const updated = UserManager.approveStudentSupervision(student.id);
    setIsProcessing(false);
    setIsLearnMoreOpen(false);
    setFeedbackMsg({
      type: "success",
      text: `Supervision access granted to ${schoolName}. Your flight school can now track your mock progress and issue SACAA exam sign-offs.`
    });
    if (updated && onStatusChange) {
      onStatusChange(updated);
    }
    setTimeout(() => setFeedbackMsg(null), 6000);
  };

  const handleDeny = () => {
    setIsProcessing(true);
    const updated = UserManager.denyStudentSupervision(student.id);
    setIsProcessing(false);
    setIsLearnMoreOpen(false);
    setFeedbackMsg({
      type: "denied",
      text: `Request denied. Your self-funded student pass and test results remain 100% private to you. ${schoolName} will not see your test scores.`
    });
    if (updated && onStatusChange) {
      onStatusChange(updated);
    }
    setTimeout(() => setFeedbackMsg(null), 6000);
  };

  return (
    <>
      {/* Toast Feedback */}
      {feedbackMsg && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 animate-fadeIn mb-4 ${
          feedbackMsg.type === "success"
            ? "bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
            : "bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
        }`}>
          {feedbackMsg.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
          ) : (
            <Lock className="w-5 h-5 text-slate-400 flex-shrink-0" />
          )}
          <span className="text-xs font-semibold">{feedbackMsg.text}</span>
        </div>
      )}

      {/* Access Request Banner */}
      <div className="rounded-2xl border-2 border-amber-400/80 dark:border-amber-500/60 bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-amber-50/90 dark:from-amber-950/40 dark:via-orange-950/30 dark:to-amber-950/40 p-5 sm:p-6 shadow-md mb-6 animate-fadeIn">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-amber-500 text-white shadow-sm flex-shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900/80 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                  ACTION REQUIRED • SUPERVISION REQUEST
                </span>
                <span className="text-xs text-amber-800/60 dark:text-amber-400/60">•</span>
                <span className="text-xs text-amber-900 dark:text-amber-300 font-bold">
                  {schoolName}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Flight School Supervision Access Request
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                <strong>{schoolName}</strong> ({requestedBy}) has requested permission to supervise your SACAA PPL(H) theoretical ground school readiness, inspect mock exam scores, and issue official CAR Part 61.02 exam sign-offs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-end md:self-auto flex-shrink-0">
            <button
              onClick={() => setIsLearnMoreOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Info className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Learn More</span>
            </button>

            <button
              onClick={handleDeny}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-800 dark:text-rose-300 text-xs font-bold transition-all cursor-pointer"
              title="Deny request and keep ground school completely private"
            >
              <X className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Deny / Keep Private</span>
            </button>

            <button
              onClick={handleApprove}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-all shadow-md cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Approve Access</span>
            </button>
          </div>
        </div>
      </div>

      {/* LEARN MORE PRIVACY DISCLOSURE MODAL */}
      {isLearnMoreOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn">
            <div 
              className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-canvas-border dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-400 border border-cyan-300 dark:border-cyan-800">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300">
                      PRIVACY &amp; SUPERVISION DISCLOSURE
                    </span>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                      What Will {schoolName} Be Able to See?
                    </h2>
                  </div>
                </div>

                <button
                  onClick={() => setIsLearnMoreOpen(false)}
                  className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700 dark:text-slate-300 flex-1 leading-relaxed">
                {/* Regulatory Context */}
                <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
                  <h4 className="font-bold text-blue-950 dark:text-blue-100 mb-1 flex items-center gap-1.5 text-xs">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Why Is Your Flight School Requesting Supervision?</span>
                  </h4>
                  <p className="text-[11px] text-blue-900/80 dark:text-blue-200/80 leading-relaxed">
                    Under South African Civil Aviation Regulations (CAR 2011) Part 61.02, Approved Training Organizations (ATOs) are required to verify ground school readiness before certifying student pilots for official SACAA examination bookings. When linked, your Chief Flight Instructor can view your test metrics and generate official readiness clearance documentation.
                  </p>
                </div>

                {/* What School Can See */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold uppercase tracking-wider text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>If you approve access, {schoolName} CAN see:</span>
                  </h4>
                  <ul className="space-y-2 text-slate-600 dark:text-slate-300 text-[11px]">
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span><strong>Scores across all 8 subjects:</strong> Principles of Flight, Aircraft Technical, Flight Planning, Air Law, Meteorology, Human Performance, Navigation, and Radio Communications.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span><strong>Timed SACAA Mock Exam Simulator attempts:</strong> Pass/fail status, percentage scores, and timestamped test history.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span><strong>Weak Area Deficits:</strong> Sub-topics where your practice average is below the 75% SACAA pass benchmark.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span><strong>Study Telemetry:</strong> Total logged practice hours and active study duration.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span><strong>Official PDF Export:</strong> Authority to generate and sign your SACAA CAR Part 61.02 Ground Theory Readiness Clearance Certificate.</span>
                    </li>
                  </ul>
                </div>

                {/* What School CANNOT do */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold uppercase tracking-wider text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-rose-500" />
                    <span>{schoolName} CANNOT do any of the following:</span>
                  </h4>
                  <ul className="space-y-2 text-slate-600 dark:text-slate-300 text-[11px]">
                    <li className="flex items-start gap-2">
                      <span className="text-rose-500 font-bold">•</span>
                      <span><strong>Cannot alter or revoke your license:</strong> Your independently paid access pass remains 100% active and cannot be paused or cancelled by the school.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-rose-500 font-bold">•</span>
                      <span><strong>Cannot see your billing details:</strong> Your payment method, card details, invoices, and purchase records are completely invisible to the school.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-rose-500 font-bold">•</span>
                      <span><strong>Cannot restrict your access:</strong> You retain full, unlimited access to practice mode, timed mocks, and the RAG Ground Tutor.</span>
                    </li>
                  </ul>
                </div>

                {/* CRITICAL PRIVACY RIGHT NOTICE FOR INDEPENDENT CANDIDATES */}
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2">
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <h4 className="font-bold text-amber-950 dark:text-amber-200 text-xs">
                      Important: Your Right to Study Privately
                    </h4>
                  </div>
                  <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                    Many pilots who pay for their own independent student pass do so precisely to prepare in advance, make mistakes in private, or avoid flight school scrutiny and pressure until they feel confident.
                  </p>
                  <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed font-semibold">
                    You have the absolute right to click <span className="text-rose-700 dark:text-rose-300 underline font-bold">&quot;Deny / Keep Private&quot;</span>. If you deny this request, all your mock test results, study hours, and diagnostics will remain completely private to you. {schoolName} will not be able to track your sessions or view your readiness scores.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-canvas-border dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setIsLearnMoreOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Decide Later
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleDeny}
                    disabled={isProcessing}
                    className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 text-xs font-bold transition-all cursor-pointer"
                  >
                    Deny Request (Keep Private)
                  </button>

                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={isProcessing}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve Access for {schoolName}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
