"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon } from "lucide-react";
import { ProfileManager } from "@/lib/profileManager";

interface ThemeToggleProps {
  className?: string;
  variant?: "compact" | "segmented" | "icon-only";
}

export function ThemeToggle({ className = "", variant = "compact" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const initialTheme = ProfileManager.getTheme();
    setTheme(initialTheme);
    ProfileManager.applyInitialTheme();

    const handleThemeChange = (e: any) => {
      setTheme(e.detail?.theme || ProfileManager.getTheme());
    };

    window.addEventListener("rotorcraft_theme_changed", handleThemeChange);
    return () => window.removeEventListener("rotorcraft_theme_changed", handleThemeChange);
  }, []);

  const handleToggle = () => {
    const next = ProfileManager.toggleTheme();
    setTheme(next);
  };

  if (!mounted) {
    return (
      <div className={`w-8 h-8 rounded-lg bg-slate-100/50 ${className}`} />
    );
  }

  if (variant === "icon-only") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={theme === "light" ? "Switch to Night Mode (Dark)" : "Switch to Day Mode (Light)"}
        aria-label={theme === "light" ? "Switch to Night Mode (Dark)" : "Switch to Day Mode (Light)"}
        className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
          theme === "dark"
            ? "bg-indigo-900 border-indigo-700/80 text-cyan-400 hover:bg-indigo-800"
            : "bg-indigo-900 border-indigo-700/80 text-amber-400 hover:bg-indigo-850"
        } ${className}`}
      >
        {theme === "dark" ? (
          <Moon className="w-4 h-4 text-cyan-400 fill-cyan-400/20" />
        ) : (
          <Sun className="w-4 h-4 text-amber-400" />
        )}
      </button>
    );
  }

  if (variant === "segmented") {
    return (
      <div
        className={`inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold ${className}`}
        role="group"
        aria-label="Visual theme selector"
      >
        <button
          type="button"
          onClick={() => {
            ProfileManager.setTheme("light");
            setTheme("light");
          }}
          title="Day Mode (Light)"
          aria-label="Day Mode (Light)"
          aria-pressed={theme === "light"}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
            theme === "light"
              ? "bg-white text-amber-600 shadow-sm font-bold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Sun className="w-4 h-4 text-amber-500 flex-shrink-0" />
          <span>Day Mode</span>
        </button>

        <button
          type="button"
          onClick={() => {
            ProfileManager.setTheme("dark");
            setTheme("dark");
          }}
          title="Night Mode (Dark)"
          aria-label="Night Mode (Dark)"
          aria-pressed={theme === "dark"}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
            theme === "dark"
              ? "bg-indigo-900 text-cyan-300 shadow-sm font-bold"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Moon className="w-4 h-4 text-cyan-400 fill-cyan-400/20 flex-shrink-0" />
          <span>Night Mode</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={theme === "light" ? "Switch to Night Mode (Dark)" : "Switch to Day Mode (Light)"}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition-all text-xs font-semibold ${
        theme === "dark"
          ? "bg-indigo-900/90 border-indigo-700/80 text-cyan-400 hover:bg-indigo-800"
          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
      } ${className}`}
    >
      {theme === "dark" ? (
        <>
          <Moon className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400/20" />
          <span className="text-[11px]">Night Mode</span>
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-500" />
          <span className="text-[11px]">Day Mode</span>
        </>
      )}
    </button>
  );
}
