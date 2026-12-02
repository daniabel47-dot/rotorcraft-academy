"use client";

import React, { useState } from "react";
import { Brain, AlertTriangle, ShieldCheck, Activity, Eye, Gauge } from "lucide-react";

interface IllusionCase {
  id: string;
  category: "vestibular" | "visual";
  name: string;
  trigger: string;
  sensation: string;
  danger: string;
  action: string;
}

const ILLUSION_CASES: IllusionCase[] = [
  {
    id: "leans",
    category: "vestibular",
    name: "The Leans",
    trigger: "Slow unperceived bank (≤ 2°/sec — below semicircular canal threshold) followed by abrupt wing leveling.",
    sensation: "Powerful false sensation of banking in the opposite direction after leveling the wings.",
    danger: "Pilot leans body or rolls controls back toward the original undetected bank.",
    action: "Hold wings strictly level by Attitude Indicator; ignore the physical urge to roll back.",
  },
  {
    id: "coriolis",
    category: "vestibular",
    name: "Coriolis Illusion",
    trigger: "Abrupt head movement in a different axis (e.g. looking down for a chart) during a prolonged constant-rate turn.",
    sensation: "Overwhelming illusion of simultaneous rolling, pitching, and yawing on a completely different axis.",
    danger: "Pilot reacts to violent tumbling cue and puts the aircraft into a dangerous attitude.",
    action: "Avoid abrupt head movements in IMC turns; lock scan onto Attitude Indicator & instruments.",
  },
  {
    id: "graveyard",
    category: "vestibular",
    name: "Graveyard Spiral",
    trigger: "Prolonged coordinated turn (15–20 s) until fluid catches up; leveling wings feels like turning the opposite way.",
    sensation: "Pilot feels wings are turning opposite, re-enters original bank, sees altitude drop, and pulls aft.",
    danger: "Pulling back tightens the banked spiral, accelerating airspeed and altitude loss.",
    action: "Roll wings level FIRST on the Attitude Indicator, then gently arrest descent.",
  },
  {
    id: "somatogravic",
    category: "vestibular",
    name: "Somatogravic Illusion",
    trigger: "Rapid takeoff acceleration shifts heavy otolith crystals backward due to inertia.",
    sensation: "Extreme nose-up pitch or tumbling-backward attitude (opposite on rapid throttle reduction).",
    danger: "Pilot pushes cyclic/stick forward into a nose-low dive (or pulls back into a stall on deceleration).",
    action: "Cross-check pitch attitude, VSI, and airspeed on instruments during dark-night takeoffs and go-arounds.",
  },
  {
    id: "inversion",
    category: "vestibular",
    name: "Inversion Illusion",
    trigger: "Abrupt transition from a steep climb to straight-and-level flight shifts otolith crystals.",
    sensation: "Physical sensation of tumbling backward or being inverted.",
    danger: "Disoriented pilot abruptly pushes controls forward into a steep nose-low dive.",
    action: "Transition smoothly and verify level pitch attitude directly on the Attitude Indicator.",
  },
  {
    id: "elevator",
    category: "vestibular",
    name: "Elevator Illusion",
    trigger: "Sudden upward vertical acceleration from an updraft shifts otolith organs downward.",
    sensation: "Abrupt climb sensation (or abrupt descent sensation in a severe downdraft).",
    danger: "Pilot pushes forward into a nose-down dive (or pulls into an excessive nose-up attitude in a downdraft).",
    action: "Maintain controlled attitude by instruments; let vertical drafts settle without over-controlling.",
  },
  {
    id: "narrow-rwy",
    category: "visual",
    name: "Narrow / Upslope Runway",
    trigger: "Approaching a narrower-than-usual runway or upsloping terrain/runway.",
    sensation: "Runway appears farther away; aircraft feels higher than actual altitude.",
    danger: "Pilot pitches down and flies a dangerously low approach, risking obstacle strike or landing short.",
    action: "Cross-check altimeter, VSI, and PAPI/VASI glidepath indicators.",
  },
  {
    id: "wide-rwy",
    category: "visual",
    name: "Wide / Downslope Runway",
    trigger: "Approaching a wider-than-usual runway or downsloping terrain/runway.",
    sensation: "Runway appears closer; aircraft feels lower than actual altitude.",
    danger: "Pilot pitches up and flies an excessively high approach, risking hard landing or overshoot.",
    action: "Verify approach altitude on altimeter and follow PAPI/VASI visual glidepath.",
  },
  {
    id: "featureless",
    category: "visual",
    name: "Featureless Terrain / Water Refraction",
    trigger: "Approach over dark ground, calm water, snow, haze, or with rain refracting on the windscreen.",
    sensation: "Horizon appears lower or distance cues vanish; aircraft feels higher than actual altitude.",
    danger: "Pilot flies dangerously low on approach.",
    action: "Maintain strict instrument altitude cross-check and pre-planned approach profile.",
  },
  {
    id: "autokinesis",
    category: "visual",
    name: "Autokinesis / False Horizon",
    trigger: "Staring at a single bright light in pitch darkness, or aligning with sloping cloud tops / ground lights.",
    sensation: "Stationary light appears to move, or sloping cloud deck looks like the true horizon.",
    danger: "Pilot maneuvers to chase the illusory light or banks wings to match the false horizon.",
    action: "Shift gaze periodically (never stare at one light); level wings exclusively to the Attitude Indicator.",
  },
];

/**
 * Interactive Flight Illusion & Disorientation Diagnostic Lab
 */
export function IllusionSimulator() {
  const [tab, setTab] = useState<"vestibular" | "visual">("vestibular");
  const visibleCases = ILLUSION_CASES.filter((c) => c.category === tab);
  const [selectedId, setSelectedId] = useState<string>("leans");

  const activeCase =
    visibleCases.find((c) => c.id === selectedId) || visibleCases[0];

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Brain className="w-3.5 h-3.5" />
            <span>Interactive Flight Illusion Diagnostic Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Trigger → False Sensation → Safe Instrument Recovery
          </h4>
        </div>

        <div className="inline-flex rounded-lg bg-indigo-950 p-0.5 border border-indigo-800">
          <button
            type="button"
            onClick={() => {
              setTab("vestibular");
              setSelectedId("leans");
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              tab === "vestibular"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Activity className="w-3 h-3" />
            <span>Vestibular (6)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("visual");
              setSelectedId("narrow-rwy");
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              tab === "visual"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Eye className="w-3 h-3" />
            <span>Optical / Landing (4)</span>
          </button>
        </div>
      </div>

      {/* Selector Chips */}
      <div className="flex flex-wrap gap-1.5">
        {visibleCases.map((item) => {
          const isSelected = item.id === activeCase.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                isSelected
                  ? "bg-cyan-500 text-indigo-950 border-cyan-400 shadow-xs"
                  : "bg-indigo-950/70 text-slate-200 border-indigo-800 hover:border-cyan-500/50"
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      {/* Diagnostic Readout */}
      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800 space-y-1">
          <span className="font-mono text-[10px] uppercase font-bold text-cyan-400 block">
            1. Physical Trigger
          </span>
          <p className="text-slate-200 leading-relaxed">{activeCase.trigger}</p>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-amber-500/30 space-y-1">
          <span className="font-mono text-[10px] uppercase font-bold text-amber-300 block">
            2. False Pilot Sensation
          </span>
          <p className="text-amber-100 leading-relaxed">{activeCase.sensation}</p>
        </div>

        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 space-y-1">
          <span className="font-mono text-[10px] uppercase font-bold text-rose-300 block">
            3. Dangerous Instinct
          </span>
          <p className="text-rose-100 leading-relaxed">{activeCase.danger}</p>
        </div>

        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 space-y-1">
          <span className="font-mono text-[10px] uppercase font-bold text-emerald-300 block">
            4. Correct Pilot Action
          </span>
          <p className="text-emerald-100 leading-relaxed font-semibold">{activeCase.action}</p>
        </div>
      </div>
    </div>
  );
}

function getTucBand(altFt: number): { tuc: string; severity: "low" | "warn" | "critical" } {
  if (altFt >= 45000) return { tuc: "9 to 15 seconds", severity: "critical" };
  if (altFt >= 40000) return { tuc: "15 to 20 seconds", severity: "critical" };
  if (altFt >= 35000) return { tuc: "30 to 60 seconds", severity: "critical" };
  if (altFt >= 30000) return { tuc: "1 to 2 minutes", severity: "critical" };
  if (altFt >= 28000) return { tuc: "2½ to 3 minutes", severity: "critical" };
  if (altFt >= 25000) return { tuc: "3 to 5 minutes", severity: "warn" };
  if (altFt >= 22000) return { tuc: "5 to 10 minutes", severity: "warn" };
  if (altFt >= 20000) return { tuc: "30 minutes or more", severity: "warn" };
  if (altFt >= 10000) return { tuc: "Hypoxic risk zone (>10,000 ft Day)", severity: "warn" };
  return { tuc: "Normal ambient oxygen (watch >5,000 ft Night)", severity: "low" };
}

/**
 * Interactive Hypoxia, Physiological Altitude (Alcohol +2,000 ft/30 ml), TUC & Grounding Checker
 */
export function HypoxiaPhysiologyLab() {
  const [cabinAlt, setCabinAlt] = useState<number>(10000);
  const [alcohol30mlUnits, setAlcohol30mlUnits] = useState<number>(0);
  const [isNight, setIsNight] = useState<boolean>(false);

  const safeAlt = Number.isFinite(cabinAlt) ? Math.max(0, Math.min(45000, cabinAlt)) : 0;
  const safeAlcohol = Number.isFinite(alcohol30mlUnits) ? Math.max(0, Math.min(5, alcohol30mlUnits)) : 0;

  // Each 30 ml of alcohol adds ~2,000 ft of physiological altitude (Histotoxic Hypoxia)
  const effectivePhysAlt = Math.min(45000, safeAlt + safeAlcohol * 2000);
  const tucInfo = getTucBand(effectivePhysAlt);

  // Approximate PPO2 anchor interpolation (103 mmHg at SL → 55 mmHg at 10,000 ft)
  const approxPpo2 = Math.max(
    12,
    Math.round(103 * Math.exp(-0.0000627 * effectivePhysAlt))
  );

  const nightThresholdExceeded = isNight && effectivePhysAlt > 5000;
  const dayThresholdExceeded = !isNight && effectivePhysAlt > 10000;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5" />
            <span>Interactive Hypoxia &amp; TUC Physiology Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Physiological Altitude, PPO₂ &amp; Time of Useful Consciousness
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "Sea Level", alt: 0, alc: 0, night: false },
            { label: "6,000 ft Night", alt: 6000, alc: 0, night: true },
            { label: "10,000 ft + 30ml", alt: 10000, alc: 1, night: false },
            { label: "25,000 ft", alt: 25000, alc: 0, night: false },
            { label: "40,000 ft", alt: 40000, alc: 0, night: false },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setCabinAlt(preset.alt);
                setAlcohol30mlUnits(preset.alc);
                setIsNight(preset.night);
              }}
              className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Cabin / Flight Altitude (ft MSL)
          </span>
          <input
            type="number"
            step={1000}
            min={0}
            max={45000}
            value={cabinAlt}
            onChange={(e) => setCabinAlt(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Alcohol (× 30 ml = +2,000 ft)
          </span>
          <input
            type="number"
            step={1}
            min={0}
            max={5}
            value={alcohol30mlUnits}
            onChange={(e) => setAlcohol30mlUnits(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300 block">
            Flight Phase
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setIsNight(false)}
              className={`py-2 rounded-lg border font-mono text-xs font-bold cursor-pointer transition-colors ${
                !isNight
                  ? "bg-cyan-500 text-indigo-950 border-cyan-400"
                  : "bg-indigo-950 text-slate-300 border-indigo-700"
              }`}
            >
              Day
            </button>
            <button
              type="button"
              onClick={() => setIsNight(true)}
              className={`py-2 rounded-lg border font-mono text-xs font-bold cursor-pointer transition-colors ${
                isNight
                  ? "bg-amber-400 text-indigo-950 border-amber-300"
                  : "bg-indigo-950 text-slate-300 border-indigo-700"
              }`}
            >
              Night
            </button>
          </div>
        </div>
      </div>

      {/* Output Readouts */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Physiological Altitude</div>
          <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">
            {effectivePhysAlt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            {safeAlcohol > 0
              ? `${safeAlt.toLocaleString()} ft + ${(safeAlcohol * 2000).toLocaleString()} ft histotoxic`
              : "No histotoxic alcohol offset"}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Approx. Alveolar PPO₂</div>
          <div className="font-mono text-lg font-black text-white mt-0.5">~{approxPpo2} mmHg</div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            SL ~103 mmHg · 10,000 ft ~55 mmHg
          </div>
        </div>

        <div
          className={`p-3 rounded-xl bg-indigo-950/80 border ${
            tucInfo.severity === "critical"
              ? "border-rose-500/60"
              : tucInfo.severity === "warn"
              ? "border-amber-400/50"
              : "border-emerald-500/40"
          }`}
        >
          <div className="text-[10px] font-mono uppercase text-slate-400">
            Time of Useful Consciousness
          </div>
          <div
            className={`font-mono text-sm font-black mt-1 ${
              tucInfo.severity === "critical"
                ? "text-rose-400"
                : tucInfo.severity === "warn"
                ? "text-amber-300"
                : "text-emerald-400"
            }`}
          >
            {tucInfo.tuc}
          </div>
        </div>
      </div>

      {(nightThresholdExceeded || dayThresholdExceeded || safeAlcohol > 0) ? (
        <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-400/50 text-xs text-rose-100 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-300 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Hypoxia Alert:</strong>{" "}
            {safeAlcohol > 0
              ? `Histotoxic hypoxia active (${safeAlcohol * 30} ml alcohol adds +${(safeAlcohol * 2000).toLocaleString()} ft physiological altitude). `
              : ""}
            {nightThresholdExceeded
              ? "Exceeds 5,000 ft AGL night hypoxia threshold (rod cell night vision degrades rapidly). "
              : dayThresholdExceeded
              ? "Exceeds 10,000 ft AGL day hypoxia risk threshold. "
              : ""}
            <strong>IF IN DOUBT, TREAT FOR HYPOXIA</strong> — administer 100% O₂ and descend below 10,000 ft / MSA.
          </span>
        </div>
      ) : (
        <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-100 flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
          <span>
            Within normal physiological oxygen envelope ({isNight ? "≤ 5,000 ft Night" : "≤ 10,000 ft Day"}).
          </span>
        </div>
      )}

      {/* Mandatory Medical Grounding Limits Quick Reference */}
      <div className="pt-3 border-t border-indigo-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-indigo-800">
          <span className="font-mono text-[10px] font-bold text-rose-300 block">DO NOT FLY</span>
          <span className="text-slate-200">Cannot equalize via Valsalva</span>
        </div>
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-indigo-800">
          <span className="font-mono text-[10px] font-bold text-amber-300 block">24 HOURS</span>
          <span className="text-slate-200">After dental / local anaesthetic</span>
        </div>
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-indigo-800">
          <span className="font-mono text-[10px] font-bold text-amber-300 block">24 HOURS</span>
          <span className="text-slate-200">After scuba diving (any depth)</span>
        </div>
        <div className="p-2 rounded-lg bg-indigo-950/90 border border-indigo-800">
          <span className="font-mono text-[10px] font-bold text-cyan-300 block">72 HOURS</span>
          <span className="text-slate-200">After donating blood</span>
        </div>
      </div>
    </div>
  );
}
