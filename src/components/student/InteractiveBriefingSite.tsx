"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Maximize2,
  Minimize2,
  Sparkles,
} from "lucide-react";
import type { StudySiteConfig } from "@/lib/data/studySites";

export interface StudySiteProgressPayload {
  checkedCount: number;
  totalTopics: number;
  quizAnsweredCount: number;
}

interface InteractiveBriefingSiteProps {
  site: StudySiteConfig;
  userId?: string;
  onProgressChange?: (progress: StudySiteProgressPayload) => void;
}

export function InteractiveBriefingSite({
  site,
  userId,
  onProgressChange,
}: InteractiveBriefingSiteProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHeight, setIframeHeight] = useState<number>(1400);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [progress, setProgress] = useState<StudySiteProgressPayload>({
    checkedCount: 0,
    totalTopics: site.topicCount,
    quizAnsweredCount: 0,
  });

  const iframeSrc = useMemo(() => {
    const params = new URLSearchParams({
      subject: site.subjectCode,
      uid: userId || "guest",
    });
    return `${site.htmlPath}?${params.toString()}`;
  }, [site.htmlPath, site.subjectCode, userId]);

  // Lock body scroll when fullscreen focus mode is open
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  // Listen to bridge messages from the embedded Study Site
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (
        !data ||
        typeof data !== "object" ||
        data.source !== "rotorcraft-study-site" ||
        data.subject !== site.subjectCode
      ) {
        return;
      }

      if (data.type === "ROTORCRAFT_STUDY_SITE_HEIGHT" && typeof data.height === "number") {
        setIframeHeight(Math.max(800, Math.ceil(data.height) + 24));
      } else if (
        data.type === "ROTORCRAFT_STUDY_SITE_READY" ||
        data.type === "ROTORCRAFT_STUDY_SITE_STATE"
      ) {
        if (data.type === "ROTORCRAFT_STUDY_SITE_READY") {
          setIsReady(true);
        }
        const nextProgress: StudySiteProgressPayload = {
          checkedCount: typeof data.checkedCount === "number" ? data.checkedCount : 0,
          totalTopics:
            typeof data.totalTopics === "number" && data.totalTopics > 0
              ? data.totalTopics
              : site.topicCount,
          quizAnsweredCount:
            typeof data.quizAnsweredCount === "number" ? data.quizAnsweredCount : 0,
        };
        setProgress(nextProgress);
        onProgressChange?.(nextProgress);
      } else if (
        data.type === "ROTORCRAFT_STUDY_SITE_SCROLL_TO" &&
        typeof data.offsetTop === "number" &&
        !isFullscreen &&
        iframeRef.current
      ) {
        const rect = iframeRef.current.getBoundingClientRect();
        const targetY = window.scrollY + rect.top + data.offsetTop - 24;
        window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [site.subjectCode, site.topicCount, onProgressChange, isFullscreen]);

  const progressPct =
    progress.totalTopics > 0
      ? Math.round((progress.checkedCount / progress.totalTopics) * 100)
      : 0;

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#faf9f5]"
          : "rounded-2xl border border-canvas-border dark:border-slate-800 bg-[#faf9f5] shadow-card overflow-hidden"
      }
    >
      {/* Top Action & Sync Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-indigo-950 text-white border-b border-indigo-900">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-400 text-indigo-950 font-mono text-[10px] font-black tracking-wider uppercase">
            <Sparkles className="w-3 h-3" />
            {site.badge}
          </span>
          <span className="text-xs sm:text-sm font-bold text-white truncate">
            {site.title}
          </span>
          <span className="hidden md:inline text-[11px] font-mono text-indigo-300">
            · {site.sectionCount} Sections · {site.interactiveLabs.length} Interactive Labs
          </span>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Live Synced Mastery Pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[11px] font-bold border ${
              progressPct === 100
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                : "bg-white/10 text-cyan-200 border-white/15"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {progress.checkedCount}/{progress.totalTopics} Topics ({progressPct}%)
          </span>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
            title={isFullscreen ? "Exit Focus Mode (Esc)" : "Open Focus Mode"}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit Focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Focus Mode</span>
              </>
            )}
          </button>

          <a
            href={iframeSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-bold transition-colors"
            title="Open Interactive Briefing in a new browser tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Tab</span>
          </a>
        </div>
      </div>

      {/* Loading skeleton shimmer before iframe notifies ready */}
      {!isReady && (
        <div className="px-6 py-4 bg-[#f1efe8] border-b border-[#dedad0] text-xs font-mono text-[#56585c] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          Loading interactive field briefing and syncing your saved progress...
        </div>
      )}

      {/* Embedded Interactive Briefing */}
      <div className={isFullscreen ? "flex-1 overflow-y-auto" : "w-full"}>
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          title={`${site.title} — ${site.subtitle}`}
          className="w-full border-0 block bg-[#faf9f5]"
          style={{
            height: isFullscreen ? "100%" : `${iframeHeight}px`,
            minHeight: isFullscreen ? "100%" : "820px",
          }}
          scrolling={isFullscreen ? "yes" : "no"}
        />
      </div>
    </div>
  );
}
