"use client";

import React, { useState } from "react";
import { Scale, HeartPulse, CheckSquare, Check, AlertTriangle, ShieldCheck } from "lucide-react";

const SPL_PREREQUISITES = [
  "Minimum age of 16 years",
  "Valid Class 1 or Class 2 Medical Certificate",
  "Minimum of 10 hours of dual flight instruction",
  "Demonstrated knowledge of basic principles of flight",
  "Satisfactory completion of flight training exercises 1 through 13",
  "Proficient in engine failure on initial climb-out and downwind",
  "Proficient in recovering from a ballooned or bounced landing",
  "Proficient in executing a go-around from full-flaps configuration",
];

/**
 * Interactive SACAA Part 61 SPL Solo Readiness & PPL Competency/Recency Checker
 */
export function LicensingAndRecencyChecker() {
  const [mode, setMode] = useState<"spl" | "ppl">("spl");
  const [checkedIdx, setCheckedIdx] = useState<number[]>([0, 1, 2, 3]);

  // PPL Currency state
  const [monthsSinceReval, setMonthsSinceReval] = useState<number>(18);
  const [landingsLast90d, setLandingsLast90d] = useState<number>(3);

  const toggleSplItem = (idx: number) => {
    setCheckedIdx((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const splReady = checkedIdx.length === SPL_PREREQUISITES.length;

  const safeMonths = Number.isFinite(monthsSinceReval) ? Math.max(0, Math.min(120, monthsSinceReval)) : 0;
  const safeLandings = Number.isFinite(landingsLast90d) ? Math.max(0, Math.min(50, landingsLast90d)) : 0;

  const competencyStatus =
    safeMonths <= 24
      ? {
          level: "current" as const,
          title: "Competency Current (≤ 24 Months)",
          detail:
            "Licence remains current (10-year validity provided annual currency fees are paid and revalidated every 24 months with a Grade I or Grade II instructor).",
        }
      : safeMonths <= 36
      ? {
          level: "warn" as const,
          title: "Lapsed Competency (25–36 Months)",
          detail:
            "Must undergo ground & flight training at an approved ATO, satisfy recency requirements, and pass a revalidation check in the same aircraft category.",
        }
      : {
          level: "critical" as const,
          title: "Lapsed Competency (> 36 Months)",
          detail:
            "Must REWRITE the Air Law theoretical exam, complete refresher ground & flight training at an ATO, meet recency requirements, and pass an INITIAL licence skills test.",
        };

  const paxCurrent = safeLandings >= 3;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" />
            <span>Interactive Part 61 Licensing &amp; Currency Tool</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            {mode === "spl"
              ? "SPL First Solo Prerequisites Checklist (8 Items)"
              : "PPL Competency Revalidation & 90-Day Passenger Recency"}
          </h4>
        </div>

        <div className="inline-flex rounded-lg bg-indigo-950 p-0.5 border border-indigo-800">
          <button
            type="button"
            onClick={() => setMode("spl")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              mode === "spl"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            SPL Solo Checklist
          </button>
          <button
            type="button"
            onClick={() => setMode("ppl")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              mode === "ppl"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            PPL Currency
          </button>
        </div>
      </div>

      {mode === "spl" ? (
        <>
          <div className="grid sm:grid-cols-2 gap-2">
            {SPL_PREREQUISITES.map((item, idx) => {
              const isChecked = checkedIdx.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleSplItem(idx)}
                  className={`p-2.5 rounded-lg border text-left text-xs flex items-start gap-2.5 transition-all cursor-pointer ${
                    isChecked
                      ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-100"
                      : "bg-indigo-950/70 border-indigo-800 text-slate-200 hover:border-cyan-500/50"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 mt-0.5 border ${
                      isChecked
                        ? "bg-emerald-500 border-emerald-400 text-indigo-950"
                        : "border-indigo-600 bg-indigo-950"
                    }`}
                  >
                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span className="leading-snug">{item}</span>
                </button>
              );
            })}
          </div>

          <div
            className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-2 ${
              splReady
                ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-100"
                : "bg-indigo-950/80 border-indigo-800 text-slate-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <span>
                <strong>
                  {checkedIdx.length} / {SPL_PREREQUISITES.length} Prerequisites Met
                </strong>{" "}
                {splReady
                  ? "— Eligible for instructor written solo authorization (Day VMC, no pax, domestic only)."
                  : "— Complete remaining items before solo authorization (30h dual without solo triggers Director review)."}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setCheckedIdx(splReady ? [] : SPL_PREREQUISITES.map((_, i) => i))
              }
              className="px-2 py-1 rounded bg-indigo-950 border border-indigo-700 text-[10px] font-mono font-bold text-cyan-300 cursor-pointer flex-shrink-0"
            >
              {splReady ? "Reset" : "Check All"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Months Since Last Revalidation Check
              </span>
              <input
                type="number"
                min={0}
                max={120}
                value={monthsSinceReval}
                onChange={(e) => setMonthsSinceReval(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Takeoffs &amp; Landings (Last 90 Days)
              </span>
              <input
                type="number"
                min={0}
                max={50}
                value={landingsLast90d}
                onChange={(e) => setLandingsLast90d(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div
              className={`p-3 rounded-xl border space-y-1 ${
                competencyStatus.level === "current"
                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-100"
                  : competencyStatus.level === "warn"
                  ? "bg-amber-500/15 border-amber-400/40 text-amber-100"
                  : "bg-rose-500/20 border-rose-400/50 text-rose-100"
              }`}
            >
              <span className="font-mono text-[10px] uppercase font-bold block">
                {competencyStatus.title}
              </span>
              <p className="leading-relaxed">{competencyStatus.detail}</p>
            </div>

            <div
              className={`p-3 rounded-xl border space-y-1 ${
                paxCurrent
                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-100"
                  : "bg-rose-500/20 border-rose-400/50 text-rose-100"
              }`}
            >
              <span className="font-mono text-[10px] uppercase font-bold block">
                Passenger Carrying Recency ({safeLandings} / 3 Required)
              </span>
              <p className="leading-relaxed">
                {paxCurrent
                  ? "Legal to act as PIC carrying passengers (≥ 3 takeoffs and 3 landings in same class/similar type within preceding 90 days)."
                  : "NOT legal to carry passengers — complete at least 3 takeoffs and 3 landings solo (or with an instructor) in the same class/similar type within 90 days."}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Interactive SACAA Part 67 Medical Certificate Validity & Impairment Checker
 */
export function MedicalValidityCalculator() {
  const [medClass, setMedClass] = useState<"CLASS_1" | "CLASS_2">("CLASS_2");
  const [ageBand, setAgeBand] = useState<"UNDER_40" | "40_49" | "50_59" | "60_PLUS">("UNDER_40");
  const [crewType, setCrewType] = useState<"SINGLE" | "MULTI">("SINGLE");

  let validityMonths = 60;
  let rationale = "";

  if (medClass === "CLASS_2") {
    if (ageBand === "UNDER_40") {
      validityMonths = 60;
      rationale = "Class 2 (SPL / PPL / Class II Test / Commercial Glider) under 40 years = 60 calendar months.";
    } else if (ageBand === "40_49") {
      validityMonths = 24;
      rationale = "Class 2 between 40 and 49 years = 24 calendar months.";
    } else {
      validityMonths = 12;
      rationale = "Class 2 aged 50 years or older = 12 calendar months.";
    }
  } else {
    if (ageBand === "UNDER_40") {
      validityMonths = 12;
      rationale = "Class 1 (CPL / ATPL / Class 1 Test / IR) under 40 years = 12 calendar months.";
    } else if (ageBand === "60_PLUS") {
      validityMonths = 6;
      rationale = "Class 1 aged 60+ drops to 6 calendar months for ALL commercial operations regardless of crew configuration.";
    } else if (crewType === "SINGLE") {
      validityMonths = 6;
      rationale = "Class 1 aged 40+ engaged in single-crew commercial air transport drops to 6 calendar months.";
    } else {
      validityMonths = 12;
      rationale = "Class 1 aged 40–59 in multi-crew commercial operations or holding a CPL = 12 calendar months.";
    }
  }

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <HeartPulse className="w-3.5 h-3.5" />
            <span>Interactive Part 67 Medical Validity Calculator</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Medical Certificate Class, Age &amp; Crew Validity Lookup
          </h4>
        </div>

        <div className="inline-flex rounded-lg bg-indigo-950 p-0.5 border border-indigo-800">
          <button
            type="button"
            onClick={() => setMedClass("CLASS_2")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              medClass === "CLASS_2"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Class 2 (SPL / PPL)
          </button>
          <button
            type="button"
            onClick={() => setMedClass("CLASS_1")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              medClass === "CLASS_1"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Class 1 (CPL / ATPL)
          </button>
        </div>
      </div>

      {/* Age Band Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: "UNDER_40" as const, label: "< 40 Years" },
          { id: "40_49" as const, label: "40–49 Years" },
          { id: "50_59" as const, label: "50–59 Years" },
          { id: "60_PLUS" as const, label: "60+ Years" },
        ].map((band) => (
          <button
            key={band.id}
            type="button"
            onClick={() => setAgeBand(band.id)}
            className={`py-2 px-2.5 rounded-lg border font-mono text-xs font-bold transition-colors cursor-pointer ${
              ageBand === band.id
                ? "bg-cyan-500 text-indigo-950 border-cyan-400"
                : "bg-indigo-950/80 text-slate-200 border-indigo-800 hover:border-cyan-500/50"
            }`}
          >
            {band.label}
          </button>
        ))}
      </div>

      {medClass === "CLASS_1" && (ageBand === "40_49" || ageBand === "50_59") && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[10px] font-mono uppercase text-slate-300 font-bold">
            Commercial Crew Config:
          </span>
          <button
            type="button"
            onClick={() => setCrewType("SINGLE")}
            className={`px-2.5 py-1 rounded-md border font-mono text-[11px] font-bold cursor-pointer ${
              crewType === "SINGLE"
                ? "bg-amber-400 text-indigo-950 border-amber-300"
                : "bg-indigo-950 text-slate-300 border-indigo-700"
            }`}
          >
            Single-Crew Commercial
          </button>
          <button
            type="button"
            onClick={() => setCrewType("MULTI")}
            className={`px-2.5 py-1 rounded-md border font-mono text-[11px] font-bold cursor-pointer ${
              crewType === "MULTI"
                ? "bg-emerald-400 text-indigo-950 border-emerald-300"
                : "bg-indigo-950 text-slate-300 border-indigo-700"
            }`}
          >
            Multi-Crew Commercial / CPL
          </button>
        </div>
      )}

      {/* Result Banner */}
      <div className="p-3.5 rounded-xl bg-indigo-950/90 border border-cyan-500/40 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase text-cyan-400 font-bold">
            SACAA Validity Period
          </div>
          <div className="font-mono text-xl font-black text-white mt-0.5">
            {validityMonths} Calendar Months
          </div>
          <p className="text-xs text-slate-300 mt-1">{rationale}</p>
        </div>

        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-100 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
          <span>
            {medClass === "CLASS_1"
              ? "Covers Class 1, 2, 3 & 4 privileges"
              : "Covers Class 2, 3 & 4 privileges"}
          </span>
        </div>
      </div>

      {/* Mandatory Fitness & Impairment Quick Reference */}
      <div className="pt-2 border-t border-indigo-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-rose-500/40">
          <span className="font-mono text-[10px] font-bold text-rose-300 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> ≥ 8 HOURS
          </span>
          <span className="text-slate-200">Min bottle-to-throttle</span>
        </div>
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-rose-500/40">
          <span className="font-mono text-[10px] font-bold text-rose-300 block">≤ 0.02 g/100ml</span>
          <span className="text-slate-200">Maximum BAC limit</span>
        </div>
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-amber-400/40">
          <span className="font-mono text-[10px] font-bold text-amber-300 block">&gt; 21 DAYS</span>
          <span className="text-slate-200">Illness reporting trigger</span>
        </div>
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-cyan-500/40">
          <span className="font-mono text-[10px] font-bold text-cyan-300 block">12–26 WEEKS</span>
          <span className="text-slate-200">Normal pregnancy window</span>
        </div>
      </div>
    </div>
  );
}
