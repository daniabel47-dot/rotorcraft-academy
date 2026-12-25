"use client";

import React from "react";
import Link from "next/link";
import { Lock, Sparkles, CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { PackageTier } from "@/types";
import { getPackageDefinition } from "@/lib/packageEntitlements";

interface PackageLockedPanelProps {
  currentTier: PackageTier;
  requiredTier: "ATO_PRO" | "ATO_ENTERPRISE";
  featureTitle: string;
  featureDescription: string;
  highlights: string[];
}

export function PackageLockedPanel({
  currentTier,
  requiredTier,
  featureTitle,
  featureDescription,
  highlights,
}: PackageLockedPanelProps) {
  const currentDef = getPackageDefinition(currentTier);
  const requiredDef = getPackageDefinition(requiredTier);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card overflow-hidden animate-fadeIn">
      <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-6 sm:p-8 text-white">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-mono text-[10px] font-bold uppercase tracking-wider">
            <Lock className="w-3 h-3" />
            <span>Locked on {currentDef.name}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-mono text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Requires {requiredDef.name}</span>
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black tracking-tight">{featureTitle}</h2>
        <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
          {featureDescription}
        </p>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        <div className="grid sm:grid-cols-2 gap-3">
          {highlights.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200"
            >
              <CheckCircle2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-indigo-700 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-bold text-indigo-950 dark:text-white">
                Upgrade to {requiredDef.name} ({requiredDef.priceLabel})
              </div>
              <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                Your active school package is currently <strong>{currentDef.name}</strong>. Contact Rotorcraft Academy Admin or open Live Support Chat to upgrade your school&apos;s package tier.
              </div>
            </div>
          </div>

          <Link
            href="/ato/account"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-sm flex-shrink-0"
          >
            <span>View Package &amp; Seats</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
