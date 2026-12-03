"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserProfile, UserRole } from "@/types";
import { NewUserTourManager, TourStep } from "@/lib/newUserTour";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { ModalPortal } from "@/components/ui/ModalPortal";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Info,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sliders,
  Sparkles,
  X,
} from "lucide-react";

interface NewUserTourProps {
  portalRole: UserRole;
  user?: UserProfile | null;
}

const ROLE_META: Record<UserRole, { badge: string; accent: string }> = {
  STUDENT: {
    badge: "Student New-User Tour",
    accent: "text-cyan-300 bg-cyan-500/15 border-cyan-400/30",
  },
  ATO_MANAGER: {
    badge: "ATO New-User Tour",
    accent: "text-cyan-300 bg-cyan-500/15 border-cyan-400/30",
  },
  ADMIN: {
    badge: "Admin New-User Tour",
    accent: "text-emerald-300 bg-emerald-500/15 border-emerald-400/30",
  },
};

export function NewUserTour({ portalRole, user: propUser }: NewUserTourProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [activeUser, setActiveUser] = useState<UserProfile | null>(null);
  const [isTourVisible, setIsTourVisible] = useState(false);
  const [isFeatureTourVisible, setIsFeatureTourVisible] = useState(false);
  const [showBetaNotice, setShowBetaNotice] = useState(false);
  const [showFeatureAlert, setShowFeatureAlert] = useState(false);
  const [isAtoAddUsersPending, setIsAtoAddUsersPending] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [dockTop, setDockTop] = useState(false);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  const onboardingSteps: TourStep[] = NewUserTourManager.getStepsForRole(portalRole);
  const featureSteps: TourStep[] = NewUserTourManager.getFeatureTourSteps();
  const isRunningFeatureTour = !isTourVisible && isFeatureTourVisible;
  const steps: TourStep[] = isRunningFeatureTour ? featureSteps : onboardingSteps;
  const currentStep = steps[Math.min(stepIndex, steps.length - 1)] || steps[0];

  const resolvePortalUser = useCallback((): UserProfile | null => {
    const loggedIn = UserManager.getCurrentUser() || ProfileManager.getProfile();
    if (!loggedIn || loggedIn.role !== portalRole) {
      return null;
    }

    if (portalRole === "ATO_MANAGER") {
      return propUser && propUser.role === "ATO_MANAGER" ? propUser : UserManager.getActiveAtoUser();
    }
    if (portalRole === "ADMIN") {
      return propUser && propUser.role === "ADMIN" ? propUser : UserManager.getActiveAdminUser();
    }
    return propUser && propUser.role === "STUDENT" ? propUser : ProfileManager.getProfile();
  }, [portalRole, propUser]);

  const syncTourState = useCallback(() => {
    const resolved = resolvePortalUser();
    setActiveUser(resolved);

    if (!resolved || resolved.status === "REVOKED" || resolved.status === "SUSPENDED") {
      setIsTourVisible(false);
      setIsFeatureTourVisible(false);
      setShowBetaNotice(false);
      setShowFeatureAlert(false);
      setIsAtoAddUsersPending(false);
      return;
    }

    // Onboarding Tour shows ONLY on first-login sessions; Beta Notification shows on every login;
    // New Feature Alert shows once for returning STUDENT users who have already logged in before.
    // For first-time / newly created ATOs, the Add Users onboarding modal takes immediate priority.
    const atoAddUsersPending = NewUserTourManager.isAtoAddUsersPromptActive(resolved, portalRole);
    const tourActive = NewUserTourManager.isTourActiveForUser(resolved, portalRole);
    const featureTourActive =
      !tourActive && NewUserTourManager.isFeatureTourActiveForUser(resolved, portalRole);
    const betaPending = NewUserTourManager.isBetaNotificationPending(resolved, portalRole);
    const featureAlertPending =
      !tourActive &&
      !featureTourActive &&
      NewUserTourManager.shouldShowFeatureAlert(resolved, portalRole);

    if (tourActive) {
      const savedIdx = NewUserTourManager.getSavedStepIndex(resolved.id);
      const boundedIdx = Math.min(Math.max(0, savedIdx), onboardingSteps.length - 1);
      setStepIndex(boundedIdx);
    } else if (featureTourActive) {
      const savedIdx = NewUserTourManager.getFeatureTourStepIndex(resolved.id);
      const boundedIdx = Math.min(Math.max(0, savedIdx), featureSteps.length - 1);
      setStepIndex(boundedIdx);
    }

    setIsAtoAddUsersPending(atoAddUsersPending);
    setIsTourVisible(tourActive);
    setIsFeatureTourVisible(featureTourActive);
    setShowBetaNotice(betaPending);
    setShowFeatureAlert(featureAlertPending);
  }, [resolvePortalUser, portalRole, onboardingSteps.length, featureSteps.length]);

  useEffect(() => {
    setMounted(true);
    syncTourState();

    window.addEventListener("rotorcraft_tour_state_changed", syncTourState);
    window.addEventListener("rotorcraft_profile_updated", syncTourState);
    window.addEventListener("rotorcraft_users_updated", syncTourState);
    return () => {
      window.removeEventListener("rotorcraft_tour_state_changed", syncTourState);
      window.removeEventListener("rotorcraft_profile_updated", syncTourState);
      window.removeEventListener("rotorcraft_users_updated", syncTourState);
    };
  }, [syncTourState]);

  const anyGuidedTourVisible = isTourVisible || isFeatureTourVisible;
  const isModalBlocking = isAtoAddUsersPending || showBetaNotice || showFeatureAlert;

  // Keep user on the exact page corresponding to the active tour step (after modals are closed)
  useEffect(() => {
    if (!mounted || !anyGuidedTourVisible || isModalBlocking || !currentStep) return;

    const currentPath =
      typeof window !== "undefined" ? window.location.pathname : pathname;
    if (currentPath !== currentStep.route) {
      router.push(currentStep.route);
    }

    // Scroll main viewport cleanly to the top so the user sees the feature being explained
    const mainEl = document.querySelector("main");
    if (mainEl && typeof mainEl.scrollTo === "function") {
      mainEl.scrollTo({ top: 0, behavior: "smooth" });
    }
    // Intentionally keyed on step transitions so we don't double-push mid-navigation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, anyGuidedTourVisible, isModalBlocking, stepIndex, currentStep?.route, router]);

  // Subtle pulsing highlight on the matching sidebar navigation item
  useEffect(() => {
    const clearHighlight = () => {
      if (highlightedElRef.current) {
        highlightedElRef.current.classList.remove(
          "ring-2",
          "ring-cyan-300",
          "ring-offset-2",
          "ring-offset-indigo-900",
          "animate-pulse"
        );
        highlightedElRef.current = null;
      }
    };

    clearHighlight();

    if (!mounted || !anyGuidedTourVisible || isModalBlocking || !currentStep?.sidebarHref) {
      return clearHighlight;
    }

    const navLink = document.querySelector(
      `aside nav a[href="${currentStep.sidebarHref}"]`
    ) as HTMLElement | null;

    if (navLink) {
      navLink.classList.add(
        "ring-2",
        "ring-cyan-300",
        "ring-offset-2",
        "ring-offset-indigo-900",
        "animate-pulse"
      );
      highlightedElRef.current = navLink;
    }

    return clearHighlight;
  }, [mounted, anyGuidedTourVisible, isModalBlocking, currentStep, pathname]);

  const handleSkipOrFinish = useCallback(() => {
    if (isRunningFeatureTour) {
      NewUserTourManager.dismissFeatureTour(activeUser);
      setIsFeatureTourVisible(false);
      return;
    }
    NewUserTourManager.dismissTour(activeUser);
    setShowBetaNotice(false);
    setIsTourVisible(false);
  }, [activeUser, isRunningFeatureTour]);

  const handleCloseBetaNotice = useCallback(() => {
    if (!activeUser) return;
    NewUserTourManager.acknowledgeBetaNotification(activeUser.id);
    setShowBetaNotice(false);
  }, [activeUser]);

  const handleDismissFeatureAlert = useCallback(() => {
    NewUserTourManager.dismissFeatureAlert(activeUser);
    setShowFeatureAlert(false);
  }, [activeUser]);

  const handleStartFeatureTour = useCallback(() => {
    if (!activeUser) return;
    setShowFeatureAlert(false);
    setStepIndex(0);
    NewUserTourManager.startFeatureTour(activeUser);
    const firstStep = featureSteps[0];
    if (firstStep && pathname !== firstStep.route) {
      router.push(firstStep.route);
    }
  }, [activeUser, featureSteps, pathname, router]);

  const goToStep = useCallback(
    (nextIdx: number) => {
      if (!activeUser) return;
      if (nextIdx >= steps.length) {
        handleSkipOrFinish();
        return;
      }
      const bounded = Math.max(0, Math.min(nextIdx, steps.length - 1));
      setStepIndex(bounded);
      if (isRunningFeatureTour) {
        NewUserTourManager.setFeatureTourStepIndex(activeUser.id, bounded);
      } else {
        NewUserTourManager.setSavedStepIndex(activeUser.id, bounded);
      }

      const targetStep = steps[bounded];
      if (targetStep && pathname !== targetStep.route) {
        router.push(targetStep.route);
      }
    },
    [activeUser, steps, handleSkipOrFinish, isRunningFeatureTour, pathname, router]
  );

  // Keyboard navigation for the guided tour (ModalPortal handles Escape for Beta/Feature Alerts)
  useEffect(() => {
    if (!mounted || !anyGuidedTourVisible || isModalBlocking) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        e.preventDefault();
        handleSkipOrFinish();
      } else if (!isTyping && e.key === "ArrowRight") {
        e.preventDefault();
        goToStep(stepIndex + 1);
      } else if (!isTyping && e.key === "ArrowLeft" && stepIndex > 0) {
        e.preventDefault();
        goToStep(stepIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mounted, anyGuidedTourVisible, isModalBlocking, stepIndex, goToStep, handleSkipOrFinish]);

  if (
    !mounted ||
    !activeUser ||
    isAtoAddUsersPending ||
    (!showBetaNotice && !showFeatureAlert && !anyGuidedTourVisible)
  ) {
    return null;
  }

  const roleMeta = isRunningFeatureTour
    ? {
        badge: "New Feature Tour · Study Overview",
        accent: "text-emerald-300 bg-emerald-500/15 border-emerald-400/35",
      }
    : ROLE_META[portalRole];

  if (showBetaNotice) {
    return (
      <ModalPortal
        isOpen={true}
        onClose={handleCloseBetaNotice}
        maxWidth="max-w-lg"
        overlayClassName="cursor-pointer !bg-slate-950/75"
        className="cursor-default !bg-indigo-950 !border-amber-400/45 !shadow-[0_20px_60px_-15px_rgba(245,158,11,0.35)] text-white"
      >
        <div aria-label="Beta Notification">
          {/* Top Accent Bar */}
          <div className="h-1.5 w-full rounded-t-2xl bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400" />

          {/* Header Bar */}
          <div className="px-5 pt-4 pb-3 border-b border-indigo-800/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border text-amber-300 bg-amber-500/15 border-amber-400/40">
                <Info className="w-3 h-3 flex-shrink-0" />
                Beta Phase
              </span>
              <span className="text-[11px] font-mono text-slate-300 font-semibold whitespace-nowrap">
                {isTourVisible ? "Before Your Tour" : "Platform Notice"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCloseBetaNotice}
              title="Close Beta Notification (Esc)"
              aria-label="Close Beta Notification"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-900/90 hover:bg-indigo-800 border border-indigo-700/80 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>

          {/* Greeting / Context Pill */}
          <div className="px-5 pt-3 flex items-center justify-between gap-2">
            {isTourVisible ? (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${roleMeta.accent}`}
              >
                <Sparkles className="w-3 h-3 flex-shrink-0" />
                {roleMeta.badge}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border text-cyan-300 bg-cyan-500/15 border-cyan-400/30">
                <Sparkles className="w-3 h-3 flex-shrink-0" />
                Rotorcraft Academy
              </span>
            )}
            {activeUser.name && (
              <span className="text-[11px] text-slate-300 truncate">
                {isTourVisible ? "Welcome," : "Welcome back,"}{" "}
                <span className="font-bold text-white">{activeUser.name.split(" ")[0]}</span>
              </span>
            )}
          </div>

          {/* Beta Notification Content */}
          <div className="px-5 py-4 space-y-3.5">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400 flex-shrink-0" />
                <span>Beta Notification</span>
              </h3>
              <p className="text-[11px] font-semibold text-amber-300/95 mt-0.5">
                Rotorcraft Academy is currently in its Beta Phase
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed">
              <p>
                Please note that this platform is currently in its{" "}
                <strong className="text-white font-bold">beta phase</strong> as we continue
                refining features and elevating every part of the ground school experience.
              </p>
              <p>
                Thank you for your assistance in ensuring that every student who uses the
                platform has a{" "}
                <strong className="text-white font-bold">seamless experience</strong> and is{" "}
                <strong className="text-white font-bold">
                  trained to the high standards of Aviation
                </strong>
                .
              </p>
            </div>

            {/* Ways to Help */}
            <div className="rounded-xl bg-indigo-900/60 border border-indigo-800/80 p-3.5 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                Ways to Help
              </div>
              <ul className="space-y-2">
                <li className="flex items-start gap-2.5 text-[11px] text-slate-200 leading-relaxed">
                  <Flag className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Flagging Questions:</strong> If you notice
                    any question, answer, or explanation that seems unclear, inaccurate, or
                    needs review, use the <strong className="text-amber-300">Flag Question</strong>{" "}
                    button so our aviation team can inspect and refine it promptly.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-[11px] text-slate-200 leading-relaxed">
                  <MessageSquare className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Customer Support Chat:</strong> Report any
                    issues or suggestions directly to our customer support team using the
                    in-platform chat feature.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-[11px] text-slate-200 leading-relaxed">
                  <Building2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Dedicated School Point of Contact:</strong>{" "}
                    You can also share any issues or suggestions with your dedicated point of
                    contact at your school.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="px-5 py-3.5 bg-indigo-900/50 border-t border-indigo-800/70 rounded-b-2xl flex items-center justify-between gap-3">
            {isTourVisible ? (
              <>
                <button
                  type="button"
                  onClick={handleSkipOrFinish}
                  className="text-xs font-semibold text-slate-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
                >
                  Skip Tour
                </button>

                <button
                  type="button"
                  onClick={handleCloseBetaNotice}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer"
                >
                  <span>Continue to Tour</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  Click outside or press Esc to close
                </span>

                <button
                  type="button"
                  onClick={handleCloseBetaNotice}
                  className="ml-auto inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Got It, Close</span>
                </button>
              </>
            )}
          </div>
        </div>
      </ModalPortal>
    );
  }

  if (showFeatureAlert) {
    return (
      <ModalPortal
        isOpen={true}
        onClose={handleDismissFeatureAlert}
        maxWidth="max-w-lg"
        overlayClassName="cursor-pointer !bg-slate-950/75"
        className="cursor-default !bg-indigo-950 !border-cyan-400/50 !shadow-[0_20px_60px_-15px_rgba(6,182,212,0.4)] text-white"
      >
        <div aria-label="New Feature Alert">
          {/* Top Accent Bar */}
          <div className="h-1.5 w-full rounded-t-2xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400" />

          {/* Header Bar */}
          <div className="px-5 pt-4 pb-3 border-b border-indigo-800/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border text-cyan-300 bg-cyan-500/15 border-cyan-400/40">
                <Sparkles className="w-3 h-3 flex-shrink-0" />
                New Feature Alert
              </span>
              <span className="text-[11px] font-mono text-emerald-300 font-semibold whitespace-nowrap">
                Study Overview + POF(H)
              </span>
            </div>

            <button
              type="button"
              onClick={handleDismissFeatureAlert}
              title="Dismiss New Feature Alert (Esc)"
              aria-label="Dismiss New Feature Alert"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-900/90 hover:bg-indigo-800 border border-indigo-700/80 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>

          {/* Content */}
          <div className="px-5 py-4 space-y-3.5">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                <span>Interactive Study Overviews Are Now Live!</span>
              </h3>
              <p className="text-[11px] font-semibold text-cyan-300/95 mt-0.5">
                Now including Helicopter Principles of Flight (POF_H) + ALW, ATG, HP, MET, FPP &amp; NAV
              </p>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">
              We&apos;ve added curated, semi-interactive <strong className="text-white">Study Overviews</strong> across your 1–8 recommended flight-training sequence — complete with live aerodynamic labs, aviation calculators, scenario drills, key-term flashcards, and unit Quick Checks.
            </p>

            {/* Highlights Box */}
            <div className="rounded-xl bg-indigo-900/60 border border-indigo-800/80 p-3.5 space-y-2.5">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                What&apos;s Included
              </div>
              <ul className="space-y-2">
                <li className="flex items-start gap-2.5 text-[11px] text-slate-200 leading-relaxed">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Interactive Modules &amp; Labs:</strong> Explore the new{" "}
                    <strong className="text-cyan-300">POF(H) Airflow/AOA &amp; Power Curve Labs</strong>, Cyclic Disc Tilt drills, MET/NAV/FPP calculators, and HP/ALW simulators right inside each subject.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-[11px] text-slate-200 leading-relaxed">
                  <Clock className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Counts Toward Study Time · Zero Impact on Overall Scores:</strong>{" "}
                    Active time spent in Study Overviews and interactive modules{" "}
                    <strong className="text-emerald-300">is calculated into your Study Time</strong>, while Quick Checks and interactive exercises{" "}
                    <strong className="text-white">do NOT affect your Overall Score or 75% SACAA Readiness average</strong>.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="px-5 py-3.5 bg-indigo-900/50 border-t border-indigo-800/70 rounded-b-2xl flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleDismissFeatureAlert}
              className="text-xs font-semibold text-slate-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
            >
              Maybe Later
            </button>

            <button
              type="button"
              onClick={handleStartFeatureTour}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer"
            >
              <span>Take Interactive Modules Tour</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </ModalPortal>
    );
  }

  if (!anyGuidedTourVisible || !currentStep) {
    return null;
  }

  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === steps.length - 1;
  const progressPercent = Math.round(((stepIndex + 1) / steps.length) * 100);

  return (
    <>
      {/* Gentle backdrop only on the initial Welcome step; Steps 2+ keep the live page fully visible & interactive */}
      {isFirstStep && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
        />
      )}

      {/* Tour Card Container */}
      <div
        role="dialog"
        aria-modal={isFirstStep}
        aria-label={`${roleMeta.badge} - Step ${stepIndex + 1} of ${steps.length}: ${currentStep.title}`}
        className={`fixed z-[80] transition-all duration-300 ease-out ${
          isFirstStep
            ? "inset-0 flex items-center justify-center p-4 pointer-events-none"
            : dockTop
            ? "top-16 right-4 sm:right-6 left-4 sm:left-auto sm:w-[420px]"
            : "bottom-4 sm:bottom-6 right-4 sm:right-6 left-4 sm:left-auto sm:w-[420px]"
        }`}
      >
        <div
          className={`pointer-events-auto w-full ${
            isFirstStep ? "max-w-lg" : "max-w-[420px]"
          } rounded-2xl bg-indigo-950 text-white border border-cyan-400/40 shadow-[0_20px_60px_-15px_rgba(8,145,178,0.45)] overflow-hidden`}
        >
          {/* Progress Bar */}
          <div className="h-1.5 w-full bg-indigo-900/90">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Header Bar */}
          <div className="px-5 pt-4 pb-3 border-b border-indigo-800/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${roleMeta.accent}`}
              >
                <Sparkles className="w-3 h-3 flex-shrink-0" />
                {roleMeta.badge}
              </span>
              <span className="text-[11px] font-mono text-slate-300 font-semibold whitespace-nowrap">
                Step {stepIndex + 1} / {steps.length}
              </span>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              {!isFirstStep && (
                <button
                  type="button"
                  onClick={() => setDockTop((prev) => !prev)}
                  title={dockTop ? "Move tour card to bottom-right" : "Move tour card to top-right"}
                  className="px-2 py-1 rounded-lg text-[10px] font-mono text-slate-300 hover:text-cyan-300 hover:bg-indigo-900 transition-colors cursor-pointer"
                >
                  {dockTop ? "Move Down" : "Move Up"}
                </button>
              )}
              <button
                type="button"
                onClick={handleSkipOrFinish}
                title="Skip Tour (Esc)"
                aria-label="Skip Tour"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-indigo-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Page Pill */}
          <div className="px-5 pt-3 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-900/90 border border-indigo-700/70 text-[11px] font-mono text-cyan-300">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
              <span>Page: {currentStep.pageLabel}</span>
            </div>
            {isFirstStep && activeUser.name && (
              <span className="text-[11px] text-slate-300 truncate">
                Hi, <span className="font-bold text-white">{activeUser.name.split(" ")[0]}</span>
              </span>
            )}
          </div>

          {/* Step Content */}
          <div className="px-5 py-3.5 space-y-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight leading-snug flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <span>{currentStep.title}</span>
              </h3>
              <p className="text-[11px] font-semibold text-cyan-300/90 mt-0.5">
                {currentStep.subtitle}
              </p>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">
              {currentStep.description}
            </p>

            {/* Concise How-To Checklist */}
            <div className="rounded-xl bg-indigo-900/60 border border-indigo-800/80 p-3 space-y-1.5">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                How to use it
              </div>
              <ul className="space-y-1.5">
                {currentStep.howToUse.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-[11px] text-slate-200 leading-relaxed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Step Dots + Navigation Controls */}
          <div className="px-5 py-3.5 bg-indigo-900/50 border-t border-indigo-800/70 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSkipOrFinish}
              className="text-xs font-semibold text-slate-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
            >
              Skip Tour
            </button>

            <div className="flex items-center gap-2">
              {!isFirstStep && (
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex - 1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-indigo-700 bg-indigo-900 hover:bg-indigo-800 text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer"
              >
                <span>
                  {isFirstStep ? "Start Tour" : isLastStep ? "Finish Tour" : "Next"}
                </span>
                {isLastStep ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
