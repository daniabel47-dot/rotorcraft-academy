"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { FlaggedQuestionRecord } from "@/types";
import { 
  Bell, 
  Bookmark, 
  CheckCircle2, 
  ExternalLink, 
  Clock, 
  User, 
  AlertTriangle,
  X,
  Check
} from "lucide-react";

export function AdminNotificationBell() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingFlags, setPendingFlags] = useState<FlaggedQuestionRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      setPendingFlags(FlaggedQuestionManager.getPendingFlags());
      setUnreadCount(FlaggedQuestionManager.getUnreadCount());
    };

    sync();
    window.addEventListener("rotorcraft_flagged_questions_updated", sync);
    return () => window.removeEventListener("rotorcraft_flagged_questions_updated", sync);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        FlaggedQuestionManager.markAllAsRead();
      }
      return next;
    });
  };

  const handleResolve = (flagId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    FlaggedQuestionManager.resolveFlag(flagId, "Operations Admin", "Verified and approved by admin");
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return "Recent";
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-ZA", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={handleToggle}
        className={`relative p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
          pendingFlags.length > 0
            ? "border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100"
            : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
        }`}
        title={`${pendingFlags.length} Question(s) Flagged for Review by Cadets`}
      >
        <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        {pendingFlags.length > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-mono font-bold text-white shadow-xs animate-pulse">
            {pendingFlags.length}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-canvas-border dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden animate-fadeIn">
          {/* Header */}
          <div className="p-4 border-b border-canvas-border dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-850">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Bookmark className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-indigo-950 dark:text-white">
                  Cadet Flagged Questions
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {pendingFlags.length} {pendingFlags.length === 1 ? "question requires" : "questions require"} content verification
                </p>
              </div>
            </div>

            <Link
              href="/admin/questions?status=FLAGGED"
              onClick={() => setIsOpen(false)}
              className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              View All
            </Link>
          </div>

          {/* List of Flags */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {pendingFlags.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="font-bold text-slate-700 dark:text-slate-200">All questions verified</p>
                <p className="text-[11px] mt-0.5">No questions currently flagged by students.</p>
              </div>
            ) : (
              pendingFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs space-y-2 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                        {flag.subject_code}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {flag.question_id}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                        {flag.exam_mode}
                      </span>
                    </div>

                    <span className="text-[10px] text-slate-400 font-mono">
                      {formatDateTime(flag.flagged_at)}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {flag.question_text}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>{flag.flagged_by_name}</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleResolve(flag.id, e)}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center gap-1"
                        title="Mark flag as reviewed & resolved"
                      >
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Resolve</span>
                      </button>

                      <Link
                        href={`/admin/questions?search=${flag.question_id}`}
                        onClick={() => setIsOpen(false)}
                        className="px-2.5 py-1 rounded bg-indigo-900 hover:bg-indigo-800 text-cyan-400 text-[10px] font-bold transition-colors flex items-center gap-1"
                      >
                        <span>Review</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {pendingFlags.length > 0 && (
            <div className="p-2.5 bg-slate-50 dark:bg-slate-850 border-t border-canvas-border dark:border-slate-800 text-center">
              <Link
                href="/admin/questions?status=FLAGGED"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center justify-center gap-1"
              >
                <span>Open Question Bank Review Queue</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
