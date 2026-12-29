"use client";

import React from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import {
  PlatformTimeBreakdown,
  UserActivitySummary,
  EMPTY_TIME_BREAKDOWN,
  formatRelativeOnlineTime,
} from "@/lib/userActivity";
import { formatStudyDuration } from "@/lib/utils";
import { SUBJECTS } from "@/lib/data/subjects";
import {
  X,
  Clock,
  BookOpen,
  ClipboardCheck,
  Award,
  Bot,
  Compass,
} from "lucide-react";

interface PlatformTimeBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userEmail?: string;
  userRole?: string;
  activityInfo?: UserActivitySummary | null;
  timeBreakdown?: PlatformTimeBreakdown | null;
}

export function PlatformTimeBreakdownModal({
  isOpen,
  onClose,
  userName,
  userEmail,
  userRole,
  activityInfo,
  timeBreakdown,
}: PlatformTimeBreakdownModalProps) {
  if (!isOpen) return null;

  const breakdown = timeBreakdown || activityInfo?.timeBreakdown || EMPTY_TIME_BREAKDOWN;
  const totalSeconds = Math.max(0, breakdown.totalSeconds || 0);
  const botQueries = activityInfo?.telemetrySummary?.botInteractionCount ?? 0;
  const completedMocks = activityInfo?.telemetrySummary?.completedMocks ?? 0;
  const totalSessions = activityInfo?.telemetrySummary?.totalSessions ?? 0;

  const pctOf = (secs: number) =>
    totalSeconds > 0 ? Math.round((Math.max(0, secs) / totalSeconds) * 100) : 0;

  const items = [
    {
      key: "overview",
      label: "Overview",
      subtitle: "Study Overviews & Interactive Modules",
      seconds: breakdown.overviewSeconds || 0,
      icon: BookOpen,
      barColor: "bg-cyan-500",
      badgeClass:
        "bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800",
      iconClass: "text-cyan-600 dark:text-cyan-400",
      extra: activityInfo?.overviewProgress
        ? `${activityInfo.overviewProgress.completedUnits}/${activityInfo.overviewProgress.totalUnits} sections reviewed`
        : undefined,
    },
    {
      key: "practice",
      label: "Practice",
      subtitle: "Practice Mode & Weak-Area Drills",
      seconds: breakdown.practiceSeconds || 0,
      icon: ClipboardCheck,
      barColor: "bg-indigo-500",
      badgeClass:
        "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
      iconClass: "text-indigo-600 dark:text-indigo-400",
      extra:
        totalSessions - completedMocks > 0
          ? `${totalSessions - completedMocks} practice ${totalSessions - completedMocks === 1 ? "session" : "sessions"}`
          : undefined,
    },
    {
      key: "mock",
      label: "Mock",
      subtitle: "Timed SACAA Mock Examinations",
      seconds: breakdown.mockSeconds || 0,
      icon: Award,
      barColor: "bg-emerald-500",
      badgeClass:
        "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
      iconClass: "text-emerald-600 dark:text-emerald-400",
      extra:
        completedMocks > 0
          ? `${completedMocks} completed ${completedMocks === 1 ? "mock" : "mocks"}`
          : undefined,
    },
    {
      key: "rag",
      label: "RAG",
      subtitle: "AI Ground Tutor & Textbook Queries",
      seconds: breakdown.ragSeconds || 0,
      icon: Bot,
      barColor: "bg-amber-500",
      badgeClass:
        "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
      iconClass: "text-amber-600 dark:text-amber-400",
      extra:
        botQueries > 0
          ? `${botQueries} RAG ${botQueries === 1 ? "query" : "queries"}`
          : undefined,
    },
  ];

  const otherSeconds = Math.max(0, breakdown.otherSeconds || 0);
  const overviewBySubjectEntries = Object.entries(breakdown.overviewBySubject || {})
    .filter(([, secs]) => Number(secs) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]));

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose} maxWidth="max-w-xl">
      <div className="relative p-6 sm:p-7 space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          aria-label="Close time breakdown"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="pr-10">
          <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Platform Time Breakdown</span>
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
            {userName}
          </h3>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
            {userEmail && <span>{userEmail}</span>}
            {userRole && (
              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold uppercase">
                {userRole}
              </span>
            )}
            {activityInfo && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    activityInfo.isOnlineNow
                      ? "bg-emerald-500 animate-pulse"
                      : activityInfo.lastOnlineAt
                      ? "bg-cyan-500/70"
                      : "bg-slate-300 dark:bg-slate-600"
                  }`}
                />
                {formatRelativeOnlineTime(activityInfo.lastOnlineAt, activityInfo.isOnlineNow, "Never")}
              </span>
            )}
          </div>
        </div>

        {/* Total Platform Time Hero */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
                Total Time Spent on Platform
              </span>
              <span className="text-2xl sm:text-3xl font-black font-mono text-indigo-950 dark:text-white">
                {formatStudyDuration(totalSeconds)}
              </span>
            </div>
            {breakdown.updatedAt && (
              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                Updated {formatRelativeOnlineTime(breakdown.updatedAt, false, "")}
              </span>
            )}
          </div>

          {/* Stacked Proportion Bar */}
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex mt-3">
            {totalSeconds > 0 && (
              <>
                {items.map((item) => {
                  const widthPct = (item.seconds / totalSeconds) * 100;
                  if (widthPct <= 0) return null;
                  return (
                    <div
                      key={item.key}
                      className={`${item.barColor} h-full transition-all`}
                      style={{ width: `${widthPct}%` }}
                      title={`${item.label}: ${formatStudyDuration(item.seconds)} (${pctOf(item.seconds)}%)`}
                    />
                  );
                })}
                {otherSeconds > 0 && (
                  <div
                    className="bg-slate-400 dark:bg-slate-500 h-full transition-all"
                    style={{ width: `${(otherSeconds / totalSeconds) * 100}%` }}
                    title={`General Portal: ${formatStudyDuration(otherSeconds)} (${pctOf(otherSeconds)}%)`}
                  />
                )}
              </>
            )}
          </div>
        </div>

        {/* Detailed Breakdown Per Item (Overview, Practice, Mock, RAG) */}
        <div className="space-y-2.5">
          {items.map((item) => {
            const Icon = item.icon;
            const pct = pctOf(item.seconds);
            return (
              <div
                key={item.key}
                className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 ${item.badgeClass}`}>
                      <Icon className={`w-4 h-4 ${item.iconClass}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.label}
                        </span>
                        {item.extra && (
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            • {item.extra}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-mono text-sm font-black text-slate-900 dark:text-white">
                      {formatStudyDuration(item.seconds)}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {pct}% of total
                    </div>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.barColor} transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}

          {otherSeconds > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
                  <Compass className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    General Portal &amp; Navigation
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    Dashboard, Notes, Analytics, History &amp; Account
                  </p>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                  {formatStudyDuration(otherSeconds)}
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  {pctOf(otherSeconds)}% of total
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Per-Subject Overview Time (when recorded) */}
        {overviewBySubjectEntries.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Overview Time by Subject
            </div>
            <div className="flex flex-wrap gap-1.5">
              {overviewBySubjectEntries.map(([code, secs]) => {
                const subj = SUBJECTS.find((s) => s.code === code);
                return (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 text-[11px] font-mono"
                  >
                    <span className="font-bold text-cyan-800 dark:text-cyan-300">
                      {subj ? subj.shortName : code}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {formatStudyDuration(secs)}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
