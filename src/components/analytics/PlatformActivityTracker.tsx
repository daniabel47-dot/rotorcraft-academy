"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { TelemetryManager } from "@/lib/telemetry";
import { ActivityTimeCategory } from "@/lib/userActivity";

interface PlatformActivityTrackerProps {
  userId?: string;
}

function resolveCategoryForPath(pathname: string | null): ActivityTimeCategory | null {
  if (!pathname) return null;
  // Subject Study Overviews already track per-subject overviewStudySeconds + activitySeconds.overview
  if (pathname.startsWith("/student/subject/")) return null;
  if (pathname.startsWith("/student/practice") || pathname.startsWith("/student/weak-area-drill")) {
    return "practice";
  }
  if (pathname.startsWith("/student/mock-exam")) {
    return "mock";
  }
  if (pathname.startsWith("/student/ai-tutor")) {
    return "rag";
  }
  if (pathname.startsWith("/student")) {
    return "other";
  }
  return null;
}

/**
 * Tracks active visible time across Student Portal routes by category
 * (Practice, Mock, RAG, and general portal browsing).
 * Subject Overview pages track per-subject overview time directly to avoid double-counting.
 */
export function PlatformActivityTracker({ userId }: PlatformActivityTrackerProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!userId) return;
    const category = resolveCategoryForPath(pathname);
    if (!category) return;

    let lastTickMs = Date.now();
    let pendingSeconds = 0;
    let hasFlushedOnce = false;

    const isRagDrawerOpen = () =>
      typeof window !== "undefined" && Boolean((window as unknown as { __rotorcraftRagDrawerOpen?: boolean }).__rotorcraftRagDrawerOpen);

    const flush = (minSeconds = 5) => {
      const now = Date.now();
      if (document.visibilityState === "visible" && !isRagDrawerOpen()) {
        const deltaSec = Math.floor((now - lastTickMs) / 1000);
        if (deltaSec > 0 && deltaSec <= 120) {
          pendingSeconds += deltaSec;
        }
      }
      lastTickMs = now;
      if (pendingSeconds >= minSeconds) {
        TelemetryManager.recordActivityTime(category, pendingSeconds, userId);
        pendingSeconds = 0;
        hasFlushedOnce = true;
      }
    };

    const interval = setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === "visible" && !isRagDrawerOpen()) {
        const deltaSec = Math.floor((now - lastTickMs) / 1000);
        if (deltaSec > 0 && deltaSec <= 120) {
          pendingSeconds += deltaSec;
        }
      }
      lastTickMs = now;
      const threshold = hasFlushedOnce ? 30 : 10;
      if (pendingSeconds >= threshold) {
        TelemetryManager.recordActivityTime(category, pendingSeconds, userId);
        pendingSeconds = 0;
        hasFlushedOnce = true;
      }
    }, 10_000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush(5);
      } else {
        lastTickMs = Date.now();
      }
    };

    const onBeforeUnload = () => flush(5);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
      flush(5);
    };
  }, [pathname, userId]);

  return null;
}
