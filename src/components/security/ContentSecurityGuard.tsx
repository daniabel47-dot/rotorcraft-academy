"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import {
  ContentSecuritySubject,
  isBlockedCopyOrExportShortcut,
  isBlockedDevToolsShortcut,
  isScreenshotShortcut,
  shouldProtectContent,
} from "@/lib/contentSecurity";
import { ShieldAlert, Lock, EyeOff } from "lucide-react";

const PROTECTED_HTML_CLASS = "rotorcraft-content-protected";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") {
    const inputEl = target as HTMLInputElement | HTMLTextAreaElement;
    return !inputEl.readOnly && !inputEl.disabled;
  }
  return target.isContentEditable;
}

export function ContentSecurityGuard() {
  const pathname = usePathname() || "";
  const [subject, setSubject] = useState<ContentSecuritySubject | null>(null);
  const [isProtected, setIsProtected] = useState(false);
  const [shieldReason, setShieldReason] = useState<"SCREENSHOT" | "FOCUS_LOST" | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenshotTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenshotLockUntilRef = useRef<number>(0);

  const showSecurityToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  const triggerScreenshotShield = useCallback(() => {
    const lockMs = 3000;
    screenshotLockUntilRef.current = Date.now() + lockMs;
    setShieldReason("SCREENSHOT");
    showSecurityToast(
      "Screenshots and screen capture are prohibited for data security and exam integrity."
    );

    // Best-effort clipboard scrub if PrintScreen captured screen pixels to clipboard
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(
            "Screenshots and unauthorized copying are disabled by Rotorcraft Academy security policy."
          )
          .catch(() => {});
      }
    } catch {
      // Ignore clipboard permission errors
    }

    if (screenshotTimerRef.current) clearTimeout(screenshotTimerRef.current);
    screenshotTimerRef.current = setTimeout(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible" && document.hasFocus()) {
        setShieldReason(null);
      } else {
        setShieldReason("FOCUS_LOST");
      }
    }, lockMs);
  }, [showSecurityToast]);

  // 1. Track active logged-in user role across login, logout, profile updates, and route changes
  useEffect(() => {
    const syncRole = () => {
      let current: ContentSecuritySubject | null = null;
      try {
        current = UserManager.getCurrentUser();
      } catch {
        current = null;
      }
      if (!current || !current.id) {
        try {
          const prof = ProfileManager.getProfile();
          if (prof && prof.id && prof.email) {
            current = prof;
          }
        } catch {
          // ignore
        }
      }
      setSubject(current);
      setIsProtected(shouldProtectContent(current, pathname));
    };

    syncRole();
    window.addEventListener("rotorcraft_profile_updated", syncRole);
    window.addEventListener("rotorcraft_users_updated", syncRole);
    window.addEventListener("storage", syncRole);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", syncRole);
      window.removeEventListener("rotorcraft_users_updated", syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, [pathname]);

  // 2. Apply CSS protection class + DOM/keyboard/blur/visibility guards when protected
  useEffect(() => {
    const html = document.documentElement;
    if (!isProtected) {
      html.classList.remove(PROTECTED_HTML_CLASS);
      setShieldReason(null);
      return;
    }

    html.classList.add(PROTECTED_HTML_CLASS);

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.clipboardData?.setData("text/plain", "");
      } catch {
        // ignore
      }
      showSecurityToast(
        "Copying text is disabled. Please use dedicated Copy buttons where provided."
      );
    };

    const handleSelectStart = (e: Event) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      showSecurityToast(
        "Right-click menu is disabled for data security and exam integrity."
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
        triggerScreenshotShield();
        return;
      }

      if (isBlockedDevToolsShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
        showSecurityToast(
          "Developer tools are restricted for data security and cheating prevention."
        );
        return;
      }

      const editable = isEditableElement(e.target);
      const blockedAction = isBlockedCopyOrExportShortcut(e, editable);
      if (blockedAction) {
        e.preventDefault();
        e.stopPropagation();
        if (blockedAction === "PRINT") {
          showSecurityToast(
            "Browser printing and Save-as-PDF are disabled. Use official Report Export buttons where authorized."
          );
        } else if (blockedAction === "COPY") {
          showSecurityToast(
            "Copying text is disabled. Please use dedicated Copy buttons where provided."
          );
        } else {
          showSecurityToast(
            "This shortcut is disabled for data security and exam integrity."
          );
        }
      }
    };

    // Some OSes (especially Windows) only fire keyup for PrintScreen
    const handleKeyUp = (e: KeyboardEvent) => {
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
        triggerScreenshotShield();
      }
    };

    const handleWindowBlur = () => {
      if (window.__rotorcraftOfficialPrintActive) return;
      // Obscure viewport immediately when OS snipping overlays or external capture apps take focus
      setShieldReason((prev) => (prev === "SCREENSHOT" ? "SCREENSHOT" : "FOCUS_LOST"));
    };

    const handleWindowFocus = () => {
      if (Date.now() < screenshotLockUntilRef.current) return;
      setShieldReason(null);
    };

    const handleVisibilityChange = () => {
      if (window.__rotorcraftOfficialPrintActive) return;
      if (document.visibilityState === "hidden") {
        setShieldReason((prev) => (prev === "SCREENSHOT" ? "SCREENSHOT" : "FOCUS_LOST"));
      } else if (document.visibilityState === "visible" && document.hasFocus()) {
        if (Date.now() >= screenshotLockUntilRef.current) {
          setShieldReason(null);
        }
      }
    };

    const handleBeforePrint = () => {
      if (window.__rotorcraftOfficialPrintActive) return;
      setShieldReason("SCREENSHOT");
    };

    document.addEventListener("copy", handleCopyOrCut, true);
    document.addEventListener("cut", handleCopyOrCut, true);
    document.addEventListener("selectstart", handleSelectStart, true);
    document.addEventListener("dragstart", handleDragStart, true);
    document.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeprint", handleBeforePrint);

    return () => {
      html.classList.remove(PROTECTED_HTML_CLASS);
      document.removeEventListener("copy", handleCopyOrCut, true);
      document.removeEventListener("cut", handleCopyOrCut, true);
      document.removeEventListener("selectstart", handleSelectStart, true);
      document.removeEventListener("dragstart", handleDragStart, true);
      document.removeEventListener("contextmenu", handleContextMenu, true);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeprint", handleBeforePrint);
    };
  }, [isProtected, showSecurityToast, triggerScreenshotShield]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (screenshotTimerRef.current) clearTimeout(screenshotTimerRef.current);
    };
  }, []);

  if (!isProtected) return null;

  const watermarkLabel = [
    "ROTORCRAFT ACADEMY • PROTECTED",
    subject?.name || subject?.email || "AUTHORIZED SESSION",
    subject?.email && subject?.name ? subject.email : null,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <>
      {/* Subtle non-interactive forensic watermark overlay (deters phone-camera / hardware capture) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[9990] pointer-events-none overflow-hidden select-none print:hidden opacity-[0.045] dark:opacity-[0.06]"
      >
        <div
          style={{ transform: "rotate(-24deg)" }}
          className="w-[160%] h-[160%] -ml-[30%] -mt-[30%] grid grid-cols-3 gap-y-28 gap-x-16 items-center justify-items-center"
        >
          {Array.from({ length: 18 }).map((_, idx) => (
            <span
              key={idx}
              className="font-mono text-[11px] font-bold tracking-widest uppercase whitespace-nowrap text-slate-900 dark:text-cyan-200"
            >
              {watermarkLabel}
            </span>
          ))}
        </div>
      </div>

      {/* Print-block fallback (only rendered by @media print when unauthorized print is triggered) */}
      <div
        id="rotorcraft-print-block-notice"
        className="hidden fixed inset-0 z-[99999] bg-white text-slate-900 items-center justify-center p-12 text-center"
      >
        <div className="max-w-md space-y-3 border border-slate-300 rounded-2xl p-8">
          <div className="text-lg font-black uppercase tracking-wide">
            Printing &amp; Screen Capture Disabled
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            For data security, privacy, and SACAA exam integrity, printing or saving pages as PDF
            is restricted for Student and ATO accounts. Official clearance reports must be exported
            using the authorized Export button.
          </p>
        </div>
      </div>

      {/* Full-Screen Anti-Screenshot / Focus-Loss Privacy Curtain */}
      {shieldReason && (
        <div
          onClick={() => {
            if (Date.now() >= screenshotLockUntilRef.current) {
              setShieldReason(null);
            }
          }}
          className="fixed inset-0 z-[99998] bg-slate-950/98 backdrop-blur-2xl flex items-center justify-center p-6 text-center select-none print:hidden"
        >
          <div className="max-w-md w-full bg-slate-900 border border-slate-700/80 rounded-3xl p-8 shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 mx-auto flex items-center justify-center">
              {shieldReason === "SCREENSHOT" ? (
                <ShieldAlert className="w-7 h-7" />
              ) : (
                <EyeOff className="w-7 h-7" />
              )}
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                <Lock className="w-3 h-3" />
                <span>Content Protection Active</span>
              </div>
              <h2 className="text-lg font-black text-white tracking-tight">
                {shieldReason === "SCREENSHOT"
                  ? "Screenshots Are Prohibited"
                  : "Protected Session Paused"}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {shieldReason === "SCREENSHOT"
                  ? "Screen capture and unauthorized copying are disabled across Rotorcraft Academy to protect SACAA exam integrity and user privacy."
                  : "Content is automatically hidden while this window is inactive or a screen-capture overlay is open. Click anywhere inside this window to resume."}
              </p>
            </div>
            {shieldReason === "FOCUS_LOST" && (
              <button
                type="button"
                onClick={() => setShieldReason(null)}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
              >
                Return to Session
              </button>
            )}
          </div>
        </div>
      )}

      {/* Non-intrusive Security Notice Toast */}
      {toastMessage && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[99999] max-w-md w-[calc(100%-2rem)] bg-slate-950 text-white border border-red-500/50 rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3 text-xs font-semibold print:hidden animate-fadeIn"
        >
          <ShieldAlert className="w-4 h-4 text-red-400 flex-shrink-0" />
          <span className="leading-snug">{toastMessage}</span>
        </div>
      )}
    </>
  );
}
