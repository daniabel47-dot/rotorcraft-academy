"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ProfileManager } from "@/lib/profileManager";
import { SessionManager } from "@/lib/sessionManager";

const HEARTBEAT_INTERVAL_MS = 10_000; // 10 seconds

/**
 * Enforces single-device sign-in across Student, ATO, and Admin portals.
 * Continuously verifies that this browser still holds the active server session;
 * if another device signs in (or already holds the session), this device is
 * immediately signed out and redirected to /login with an explanatory banner.
 */
export function SingleDeviceSessionGuard() {
  const router = useRouter();
  const isCheckingRef = useRef(false);
  const kickedRef = useRef(false);

  useEffect(() => {
    const kickToLogin = (reason: string, activeDeviceLabel?: string) => {
      if (kickedRef.current) return;
      kickedRef.current = true;
      SessionManager.clearLocalSession();
      ProfileManager.clearProfile();
      const params = new URLSearchParams({ reason });
      if (activeDeviceLabel) {
        params.set("device", activeDeviceLabel);
      }
      router.replace(`/login?${params.toString()}`);
    };

    const verifySession = async () => {
      if (isCheckingRef.current || kickedRef.current) return;
      const profile = ProfileManager.getProfile();
      if (!profile?.id || !profile?.email) return;

      isCheckingRef.current = true;
      try {
        const local = SessionManager.getLocalSession();

        // Legacy/pre-upgrade browser already signed in without a sessionId:
        // attempt to register this device; if another device is already active, kick out.
        if (!local || local.userId !== profile.id) {
          const claim = await SessionManager.claimSession({
            userId: profile.id,
            email: profile.email,
            forceTakeover: false,
          });
          if (!claim.ok && claim.blockedByOtherDevice) {
            kickToLogin("active_elsewhere", claim.activeDeviceLabel);
          }
          return;
        }

        const result = await SessionManager.validateHeartbeat(profile.id);
        if (!result.valid) {
          if (result.reason === "SIGNED_IN_ELSEWHERE") {
            kickToLogin("signed_out_elsewhere", result.activeDeviceLabel);
            return;
          }
          if (result.reason === "NO_ACTIVE_SESSION" || result.reason === "SESSION_EXPIRED") {
            // Re-claim if free; if another device claimed it in the meantime, kick out.
            const reclaim = await SessionManager.claimSession({
              userId: profile.id,
              email: profile.email,
              forceTakeover: false,
            });
            if (!reclaim.ok && reclaim.blockedByOtherDevice) {
              kickToLogin("signed_out_elsewhere", reclaim.activeDeviceLabel);
            }
          }
        }
      } finally {
        isCheckingRef.current = false;
      }
    };

    verifySession();

    const intervalId = setInterval(verifySession, HEARTBEAT_INTERVAL_MS);
    const onFocus = () => verifySession();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        verifySession();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  return null;
}
