"use client";

import React from "react";
import Link from "next/link";
import { UserProfile } from "@/types";
import { formatExamDate, getActiveStudyReminders } from "@/lib/studyReminders";
import { Bell, BookOpenCheck, Calendar, Clock } from "lucide-react";

interface StudyRemindersBannerProps {
  profile: UserProfile | null | undefined;
}

export function StudyRemindersBanner({ profile }: StudyRemindersBannerProps) {
  const reminders = React.useMemo(() => getActiveStudyReminders(profile), [profile]);

  if (reminders.length === 0) {
    return null;
  }

  const hasUrgent = reminders.some((r) => r.urgency === "URGENT");

  return (
    <div
      className={`rounded-2xl border-2 p-5 shadow-sm space-y-3.5 animate-fadeIn ${
        hasUrgent
          ? "bg-rose-50/90 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700"
          : "bg-cyan-50/90 dark:bg-cyan-950/30 border-cyan-400 dark:border-cyan-700"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-xl flex-shrink-0 ${
              hasUrgent
                ? "bg-rose-500 text-white"
                : "bg-cyan-500 text-indigo-950"
            }`}
          >
            <Bell className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-black text-sm text-slate-900 dark:text-white">
                Daily SACAA Study Reminders ({reminders.length}{" "}
                {reminders.length === 1 ? "Upcoming Exam" : "Upcoming Exams"})
              </h3>
              <span
                className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  hasUrgent
                    ? "bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-200"
                    : "bg-cyan-200 dark:bg-cyan-900 text-cyan-950 dark:text-cyan-200"
                }`}
              >
                14-Day Countdown Active
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Daily reminders activate automatically 2 weeks before each individual scheduled SACAA subject sitting.
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {reminders.map((rem) => {
          const badgeClass =
            rem.urgency === "URGENT"
              ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-700"
              : rem.urgency === "HIGH"
              ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
              : "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700";

          return (
            <div
              key={rem.subjectCode}
              className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/student/subject/${rem.subjectCode}`}
                    className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400 hover:bg-cyan-500 hover:text-indigo-950 transition-colors"
                    title={`Open ${rem.subjectName} Subject Overview`}
                  >
                    {rem.subjectCode}
                  </Link>
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                    {rem.subjectName}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeClass}`}
                  >
                    {rem.isToday
                      ? "EXAM TODAY"
                      : `${rem.daysRemaining} ${rem.daysRemaining === 1 ? "DAY" : "DAYS"} LEFT`}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatExamDate(rem.examDate)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {rem.message}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <Link
                  href={`/student/practice?subject=${rem.subjectCode}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-2xs"
                >
                  <BookOpenCheck className="w-3.5 h-3.5" />
                  <span>Practice</span>
                </Link>
                <Link
                  href={`/student/mock-exam?subject=${rem.subjectCode}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs transition-colors shadow-2xs"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Timed Mock</span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
