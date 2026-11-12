"use client";

import React, { useEffect, useState } from "react";
import { Clock, AlertTriangle } from "lucide-react";
import { formatTime } from "@/lib/utils";

interface ExamTimerProps {
  initialSeconds: number;
  onTimeExpired: () => void;
  isPaused?: boolean;
}

export function ExamTimer({ initialSeconds, onTimeExpired, isPaused = false }: ExamTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (isPaused || secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onTimeExpired();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsLeft, isPaused, onTimeExpired]);

  const isLowTime = secondsLeft < 300; // Under 5 minutes
  const isUrgent = secondsLeft < 60; // Under 1 minute

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono font-bold text-xs sm:text-sm transition-all ${
        isUrgent
          ? "bg-red-50 border-red-500 text-red-600 animate-pulse shadow-sm"
          : isLowTime
          ? "bg-amber-50 border-amber-400 text-amber-700"
          : "bg-indigo-900 border-indigo-950 text-cyan-400"
      }`}
    >
      <Clock className={`w-4 h-4 ${isUrgent ? "text-red-500 animate-spin" : isLowTime ? "text-amber-500" : "text-cyan-400"}`} />
      <span className="tracking-wider">{formatTime(secondsLeft)}</span>
      <span className="text-[10px] uppercase font-sans tracking-normal opacity-75 hidden sm:inline">
        Remaining
      </span>
    </div>
  );
}
