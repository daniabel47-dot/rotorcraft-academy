"use client";

import React, { useEffect, useState, useRef } from "react";
import { Clock } from "lucide-react";
import { formatTime } from "@/lib/utils";

interface ExamTimerProps {
  initialSeconds: number;
  onTimeExpired: () => void;
}

export function ExamTimer({ initialSeconds, onTimeExpired }: ExamTimerProps) {
  const safeInitial = Math.max(0, Math.floor(initialSeconds));
  const [secondsLeft, setSecondsLeft] = useState(safeInitial);
  const onTimeExpiredRef = useRef(onTimeExpired);
  onTimeExpiredRef.current = onTimeExpired;
  const hasExpiredRef = useRef(false);
  const endTimeRef = useRef<number>(Date.now() + safeInitial * 1000);

  // Strict non-editable, non-pausable countdown anchored to wall-clock time on mount.
  // Once started, it can only be stopped by submitting the test (unmounting the timer) or reaching 00:00.
  useEffect(() => {
    const startDuration = Math.max(0, Math.floor(initialSeconds));
    endTimeRef.current = Date.now() + startDuration * 1000;
    hasExpiredRef.current = false;
    setSecondsLeft(startDuration);

    if (startDuration <= 0) {
      hasExpiredRef.current = true;
      onTimeExpiredRef.current?.();
      return;
    }

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        onTimeExpiredRef.current?.();
      }
    };

    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
    // Intentionally locked on mount so the running exam timer can never be edited or reset mid-test
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLowTime = secondsLeft < 300 && secondsLeft > 0; // Under 5 minutes
  const isUrgent = secondsLeft < 60 && secondsLeft > 0; // Under 1 minute
  const isExpired = secondsLeft === 0;

  return (
    <div className="flex items-center">
      <div
        role="timer"
        aria-live="off"
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono font-bold text-xs sm:text-sm transition-all shadow-xs select-none ${
          isExpired
            ? "bg-red-600 border-red-700 text-white animate-pulse"
            : isUrgent
            ? "bg-red-500/10 dark:bg-red-950/40 border-red-500 text-red-600 dark:text-red-400 animate-pulse"
            : isLowTime
            ? "bg-amber-500/10 dark:bg-amber-950/40 border-amber-500 text-amber-600 dark:text-amber-400"
            : "bg-indigo-950/90 dark:bg-slate-900 border-indigo-900 dark:border-slate-700 text-cyan-400"
        }`}
      >
        <Clock
          className={`w-4 h-4 ${
            isExpired || isUrgent
              ? "text-red-500 animate-spin"
              : isLowTime
              ? "text-amber-500"
              : "text-cyan-400"
          }`}
        />
        <span className="tracking-wider">{formatTime(secondsLeft)}</span>
        <span className="text-[10px] uppercase font-sans tracking-normal opacity-75 hidden sm:inline">
          {isExpired ? "Expired" : "Remaining"}
        </span>
      </div>
    </div>
  );
}
