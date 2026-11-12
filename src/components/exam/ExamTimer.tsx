"use client";

import React, { useEffect, useState, useRef } from "react";
import { Clock, AlertTriangle, Zap, FastForward } from "lucide-react";
import { formatTime } from "@/lib/utils";

interface ExamTimerProps {
  initialSeconds: number;
  onTimeExpired: () => void;
  isPaused?: boolean;
}

export function ExamTimer({ initialSeconds, onTimeExpired, isPaused = false }: ExamTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const onTimeExpiredRef = useRef(onTimeExpired);
  onTimeExpiredRef.current = onTimeExpired;
  const hasExpiredRef = useRef(false);

  // Reset if initialSeconds changes (e.g., subject change or retake)
  useEffect(() => {
    setSecondsLeft(initialSeconds);
    hasExpiredRef.current = false;
  }, [initialSeconds]);

  useEffect(() => {
    if (isPaused || hasExpiredRef.current || secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, secondsLeft]);

  // Clean, dedicated side effect when countdown reaches 00:00
  useEffect(() => {
    if (secondsLeft === 0 && !hasExpiredRef.current) {
      hasExpiredRef.current = true;
      onTimeExpiredRef.current?.();
    }
  }, [secondsLeft]);

  // Manual fast-forward / expire triggers for testing auto-submission
  const handleFastForward5s = () => {
    if (hasExpiredRef.current) return;
    setSecondsLeft(5);
  };

  const handleExpireNow = () => {
    if (hasExpiredRef.current) return;
    setSecondsLeft(0);
    hasExpiredRef.current = true;
    onTimeExpiredRef.current?.();
  };

  const isLowTime = secondsLeft < 300 && secondsLeft > 0; // Under 5 minutes
  const isUrgent = secondsLeft < 60 && secondsLeft > 0; // Under 1 minute
  const isExpired = secondsLeft === 0;

  return (
    <div className="flex items-center gap-2">
      <div
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono font-bold text-xs sm:text-sm transition-all shadow-xs ${
          isExpired
            ? "bg-red-600 border-red-700 text-white animate-pulse"
            : isUrgent
            ? "bg-red-500/10 dark:bg-red-950/40 border-red-500 text-red-600 dark:text-red-400 animate-pulse"
            : isLowTime
            ? "bg-amber-500/10 dark:bg-amber-950/40 border-amber-500 text-amber-600 dark:text-amber-400"
            : "bg-indigo-950/90 dark:bg-slate-900 border-indigo-900 dark:border-slate-700 text-cyan-400"
        }`}
      >
        <Clock className={`w-4 h-4 ${isExpired || isUrgent ? "text-red-500 animate-spin" : isLowTime ? "text-amber-500" : "text-cyan-400"}`} />
        <span className="tracking-wider">{formatTime(secondsLeft)}</span>
        <span className="text-[10px] uppercase font-sans tracking-normal opacity-75 hidden sm:inline">
          {isExpired ? "Expired" : "Remaining"}
        </span>
      </div>

      {/* Simulator Test Controls (Allows instant verification that time-out submits as-is) */}
      {!isExpired && (
        <div className="hidden md:flex items-center gap-1">
          <button
            onClick={handleFastForward5s}
            title="Fast forward to 5 seconds remaining (Test auto-submit countdown)"
            className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-amber-950/40 text-slate-600 dark:text-slate-300 hover:text-amber-700 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1"
          >
            <FastForward className="w-3 h-3 text-amber-500" />
            <span>5s</span>
          </button>
          <button
            onClick={handleExpireNow}
            title="Simulate 00:00 time expired (Auto-submit immediately as-is)"
            className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-slate-100 hover:bg-red-100 dark:bg-slate-800 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-300 hover:text-red-700 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1"
          >
            <Zap className="w-3 h-3 text-red-500" />
            <span>Expire (0s)</span>
          </button>
        </div>
      )}
    </div>
  );
}
