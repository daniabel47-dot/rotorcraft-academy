"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserProfile, UserRole } from "@/types";
import { NewUserTourManager, TourStep } from "@/lib/newUserTour";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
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
  const [isVisible, setIsVisible] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [dockTop, setDockTop] = useState(false);
  const highlightedElRef = useRef<HTMLElement | null>(null);

  const steps: TourStep[] = NewUserTourManager.getStepsForRole(portalRole);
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
      setIsVisible(false);
      return;
    }

    // Strictly show ONLY when this first-login session was explicitly authorized for this user & role.
    // Never auto-trigger on direct URL visits or stale reloads before server data hydrates.
    if (NewUserTourManager.isTourActiveForUser(resolved, portalRole)) {
      const savedIdx = NewUserTourManager.getSavedStepIndex(resolved.id);
      const boundedIdx = Math.min(Math.max(0, savedIdx), steps.length - 1);
      setStepIndex(boundedIdx);
      setIsVisible(true);
      return;
    }

    setIsVisible(false);
  }, [resolvePortalUser, steps.length]);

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

  // Keep user on the exact page corresponding to the active tour step
  useEffect(() => {
    if (!mounted || !isVisible || !currentStep) return;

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
  }, [mounted, isVisible, stepIndex, currentStep?.route, router]);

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

    if (!mounted || !isVisible || !currentStep?.sidebarHref) {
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
  }, [mounted, isVisible, currentStep, pathname]);

  const handleSkipOrFinish = useCallback(() => {
    NewUserTourManager.dismissTour(activeUser);
    setIsVisible(false);
  }, [activeUser]);

  const goToStep = useCallback(
    (nextIdx: number) => {
      if (!activeUser) return;
      if (nextIdx >= steps.length) {
        handleSkipOrFinish();
        return;
      }
      const bounded = Math.max(0, Math.min(nextIdx, steps.length - 1));
      setStepIndex(bounded);
      NewUserTourManager.setSavedStepIndex(activeUser.id, bounded);

      const targetStep = steps[bounded];
      if (targetStep && pathname !== targetStep.route) {
        router.push(targetStep.route);
      }
    },
    [activeUser, steps, handleSkipOrFinish, pathname, router]
  );

  // Keyboard navigation: Escape skips, ArrowRight advances, ArrowLeft goes back
  useEffect(() => {
    if (!mounted || !isVisible) return;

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
  }, [mounted, isVisible, stepIndex, goToStep, handleSkipOrFinish]);

  if (!mounted || !isVisible || !currentStep || !activeUser) {
    return null;
  }

  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === steps.length - 1;
  const progressPercent = Math.round(((stepIndex + 1) / steps.length) * 100);
  const roleMeta = ROLE_META[portalRole];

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
