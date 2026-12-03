"use client";

import React, { useState } from "react";
import { Gauge, Wind, Zap, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";

/**
 * Interactive POF(H) Lab 1: Blade Airflow, Induced Flow (Downwash), Effective AOA & Induced Drag
 */
export function PofAirflowAoaLab() {
  const [collectivePitchDeg, setCollectivePitchDeg] = useState<number>(11);
  const [forwardAirspeedKt, setForwardAirspeedKt] = useState<number>(0);

  // Physics-inspired conceptual model for PPL(H) student understanding:
  // Higher collective pitch increases downwash (induced flow); higher forward airspeed
  // introduces clean air across the rotor disc, reducing downwash velocity and induced drag.
  const airspeedReliefFactor = Math.max(0.22, 1 - forwardAirspeedKt * 0.011);
  const inducedFlowAngleDeg = Number(
    Math.min(collectivePitchDeg * 0.62, collectivePitchDeg * 0.48 * airspeedReliefFactor).toFixed(1)
  );
  const effectiveAoaDeg = Number(Math.max(1.5, collectivePitchDeg - inducedFlowAngleDeg).toFixed(1));
  const inducedDragPct = Math.min(
    100,
    Math.round((inducedFlowAngleDeg / 7.5) * 100)
  );

  const flightRegime =
    forwardAirspeedKt === 0
      ? {
          label: "Stationary Hover (HOGE)",
          tone: "amber",
          summary:
            "Maximum downwash & tip vortices tilt the resultant relative wind sharply downward, reducing effective AOA and creating peak induced drag.",
        }
      : forwardAirspeedKt < 20
      ? {
          label: "Transitioning Through ETL (16–24 kt)",
          tone: "cyan",
          summary:
            "Clean air begins entering the rotor disc, reducing induced flow velocity, increasing effective AOA, and noticeably reducing power required.",
        }
      : {
          label: "Forward Cruise Flight",
          tone: "emerald",
          summary:
            "High mass flow of clean air flattens the resultant relative wind, tilting the lift vector back toward vertical and lowering induced drag.",
        };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-950 text-white border border-cyan-500/35 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
            <Wind className="w-3.5 h-3.5" />
            <span>Interactive Airflow &amp; AOA Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Induced Flow, Resultant Relative Wind &amp; Induced Drag Explorer
          </h4>
          <p className="text-xs text-slate-300 mt-0.5">
            Adjust collective pitch and forward airspeed to see how downwash tilts the resultant relative wind and changes effective AOA &amp; induced drag.
          </p>
        </div>

        <span
          className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold border ${
            flightRegime.tone === "amber"
              ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
              : flightRegime.tone === "cyan"
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/40"
              : "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
          }`}
        >
          {flightRegime.label}
        </span>
      </div>

      {/* Sliders */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-indigo-900/70 border border-indigo-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">Collective Blade Pitch Angle</span>
            <span className="font-mono font-black text-cyan-300">{collectivePitchDeg}°</span>
          </div>
          <input
            type="range"
            min={4}
            max={15}
            step={0.5}
            value={collectivePitchDeg}
            onChange={(e) => setCollectivePitchDeg(parseFloat(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span>4° (Low Pitch)</span>
            <span>10° (Hover)</span>
            <span>15° (High Pitch)</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-900/70 border border-indigo-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">Forward Airspeed (TAS)</span>
            <span className="font-mono font-black text-emerald-300">{forwardAirspeedKt} kt</span>
          </div>
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={forwardAirspeedKt}
            onChange={(e) => setForwardAirspeedKt(parseInt(e.target.value, 10))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span>0 kt (Hover)</span>
            <span>20 kt (ETL)</span>
            <span>65 kt (V_Y)</span>
            <span>90 kt</span>
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: "Zero-Wind Hover (0 kt)", pitch: 12, kt: 0 },
          { label: "Passing ETL (20 kt)", pitch: 9.5, kt: 20 },
          { label: "Cruise Climb (65 kt)", pitch: 8.5, kt: 65 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setCollectivePitchDeg(p.pitch);
              setForwardAirspeedKt(p.kt);
            }}
            className="px-2.5 py-1 rounded-lg bg-indigo-900 hover:bg-indigo-800 border border-indigo-700 text-[11px] font-semibold text-cyan-300 transition-colors cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Live Readout Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl bg-indigo-900/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Downwash Tilt</div>
          <div className="text-lg font-black font-mono text-amber-300 mt-0.5">
            -{inducedFlowAngleDeg}°
          </div>
          <div className="text-[10px] text-slate-300">Induced flow deflection</div>
        </div>
        <div className="p-3 rounded-xl bg-indigo-900/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Effective AOA</div>
          <div className="text-lg font-black font-mono text-cyan-300 mt-0.5">
            {effectiveAoaDeg}°
          </div>
          <div className="text-[10px] text-slate-300">Chord vs. resultant wind</div>
        </div>
        <div className="p-3 rounded-xl bg-indigo-900/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Induced Drag</div>
          <div
            className={`text-lg font-black font-mono mt-0.5 ${
              inducedDragPct >= 70
                ? "text-rose-400"
                : inducedDragPct >= 40
                ? "text-amber-300"
                : "text-emerald-300"
            }`}
          >
            {inducedDragPct}%
          </div>
          <div className="text-[10px] text-slate-300">Rearward lift tilt</div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-indigo-900/50 border border-cyan-500/25 text-xs text-slate-200 leading-relaxed">
        <strong className="text-cyan-300">Flight Dynamics Readout:</strong> {flightRegime.summary}
      </div>
    </div>
  );
}

/**
 * Interactive POF(H) Lab 2: Total Power Required Curve vs. Power Available & Critical Speeds (V_Y, Best Range, V_max)
 */
export function PofPowerCurveLab() {
  const [airspeedKt, setAirspeedKt] = useState<number>(65);

  const POWER_AVAILABLE = 100; // 100% rated transmission / engine power available

  // Conceptual training helicopter power curves (% of max available power)
  const calcPowers = (v: number) => {
    const induced = 62 / (1 + Math.pow(v / 26, 1.55));
    const profile = 22 + 0.045 * v + 0.00028 * v * v;
    const parasite = 0.000048 * Math.pow(v, 3);
    const total = induced + profile + parasite;
    return {
      induced: Number(induced.toFixed(1)),
      profile: Number(profile.toFixed(1)),
      parasite: Number(parasite.toFixed(1)),
      total: Number(total.toFixed(1)),
      margin: Number((POWER_AVAILABLE - total).toFixed(1)),
    };
  };

  const current = calcPowers(airspeedKt);

  // Build SVG curve points across 0..110 kt
  const chartW = 420;
  const chartH = 165;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xOf = (v: number) => padL + (v / 110) * plotW;
  const yOf = (p: number) => padT + plotH - (Math.min(120, Math.max(0, p)) / 120) * plotH;

  const speeds = Array.from({ length: 23 }, (_, i) => i * 5);
  const makePath = (fn: (v: number) => number) =>
    speeds
      .map((v, idx) => `${idx === 0 ? "M" : "L"}${xOf(v).toFixed(1)},${yOf(fn(v)).toFixed(1)}`)
      .join(" ");

  const totalPath = makePath((v) => calcPowers(v).total);
  const inducedPath = makePath((v) => calcPowers(v).induced);
  const parasitePath = makePath((v) => calcPowers(v).parasite);

  const speedStatus =
    airspeedKt <= 5
      ? {
          badge: "HOVER (HIGH POWER)",
          detail: "Induced power is at its maximum — narrow power margin and high collective demand.",
          tone: "amber",
        }
      : airspeedKt >= 58 && airspeedKt <= 72
      ? {
          badge: "V_Y — MAX POWER MARGIN",
          detail:
            "Lowest point of the Total Power Required bucket (60–70 kt). Gives best rate of climb, minimum fuel burn per hour (max endurance), and peak safety margin.",
          tone: "emerald",
        }
      : airspeedKt >= 78 && airspeedKt <= 88
      ? {
          badge: "BEST RANGE CRUISE",
          detail:
            "Tangent point from the origin (0,0) — optimizes airspeed-to-power ratio for maximum distance per unit of fuel.",
          tone: "cyan",
        }
      : current.margin <= 2
      ? {
          badge: "AT / BEYOND V_max",
          detail:
            "Total Power Required meets Power Available — zero excess power margin remains for climbing or accelerating.",
          tone: "rose",
        }
      : {
          badge: "INTERMEDIATE CRUISE",
          detail:
            airspeedKt < 58
              ? "Accelerating toward V_Y lowers induced power rapidly and increases excess power margin."
              : "Above V_Y, parasite drag grows with the cube of speed, shrinking your excess power margin.",
          tone: "cyan",
        };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-950 text-white border border-cyan-500/35 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
            <Gauge className="w-3.5 h-3.5" />
            <span>Interactive Power Required vs. Power Available Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Helicopter Power Bucket &amp; Critical Performance Speeds
          </h4>
          <p className="text-xs text-slate-300 mt-0.5">
            Slide airspeed or jump to a critical speed point to inspect Induced, Profile, and Parasite Power plus live Excess Power Margin.
          </p>
        </div>

        <span
          className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold border ${
            speedStatus.tone === "emerald"
              ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
              : speedStatus.tone === "rose"
              ? "bg-rose-500/20 text-rose-300 border-rose-400/40"
              : speedStatus.tone === "amber"
              ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
              : "bg-cyan-500/20 text-cyan-300 border-cyan-400/40"
          }`}
        >
          {speedStatus.badge}
        </span>
      </div>

      {/* Interactive SVG Bucket Curve */}
      <div className="rounded-xl bg-slate-950/80 border border-indigo-800/80 p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full max-w-[460px] mx-auto block">
          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1" />

          {/* Power Available Horizontal Line */}
          <line
            x1={padL}
            y1={yOf(POWER_AVAILABLE)}
            x2={padL + plotW}
            y2={yOf(POWER_AVAILABLE)}
            stroke="#10B981"
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          <text x={padL + 6} y={yOf(POWER_AVAILABLE) - 4} fill="#34D399" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
            Power Available (100%)
          </text>

          {/* Induced & Parasite Reference Curves */}
          <path d={inducedPath} fill="none" stroke="#F59E0B" strokeWidth="1.3" strokeOpacity="0.65" />
          <path d={parasitePath} fill="none" stroke="#F43F5E" strokeWidth="1.3" strokeOpacity="0.65" />

          {/* Total Power Required Bucket Curve */}
          <path d={totalPath} fill="none" stroke="#22D3EE" strokeWidth="2.6" />

          {/* Vertical Excess Power Margin Indicator at selected airspeed */}
          {current.margin > 0 && (
            <line
              x1={xOf(airspeedKt)}
              y1={yOf(POWER_AVAILABLE)}
              x2={xOf(airspeedKt)}
              y2={yOf(current.total)}
              stroke="#34D399"
              strokeWidth="2.2"
              strokeOpacity="0.85"
            />
          )}

          {/* Active Airspeed Dot */}
          <circle
            cx={xOf(airspeedKt)}
            cy={yOf(current.total)}
            r="5"
            fill="#22D3EE"
            stroke="#090D16"
            strokeWidth="2"
          />

          {/* X-axis labels */}
          {[0, 30, 65, 85, 105].map((v) => (
            <text
              key={v}
              x={xOf(v)}
              y={chartH - 7}
              fill="#94A3B8"
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor="middle"
            >
              {v === 65 ? "65 (V_Y)" : `${v}kt`}
            </text>
          ))}
        </svg>
      </div>

      {/* Airspeed Slider + Critical Speed Presets */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-200">Selected True Airspeed (TAS)</span>
          <span className="font-mono font-black text-cyan-300 text-sm">{airspeedKt} kt</span>
        </div>
        <input
          type="range"
          min={0}
          max={110}
          step={1}
          value={airspeedKt}
          onChange={(e) => setAirspeedKt(parseInt(e.target.value, 10))}
          className="w-full accent-cyan-400 cursor-pointer"
        />

        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "Hover (0 kt)", v: 0 },
            { label: "Point 1: V_Y (65 kt)", v: 65 },
            { label: "Point 3: Best Range (82 kt)", v: 82 },
            { label: "Point 2: V_max (103 kt)", v: 103 },
          ].map((pt) => (
            <button
              key={pt.label}
              type="button"
              onClick={() => setAirspeedKt(pt.v)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                Math.abs(airspeedKt - pt.v) <= 2
                  ? "bg-cyan-500 text-indigo-950 border-cyan-400"
                  : "bg-indigo-900 hover:bg-indigo-800 border-indigo-700 text-cyan-300"
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Power Breakdown Readout */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-2.5 rounded-xl bg-indigo-900/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-amber-300">Induced</div>
          <div className="text-base font-black font-mono text-white">{current.induced}%</div>
        </div>
        <div className="p-2.5 rounded-xl bg-indigo-900/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-300">Rotor Profile</div>
          <div className="text-base font-black font-mono text-white">{current.profile}%</div>
        </div>
        <div className="p-2.5 rounded-xl bg-indigo-900/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-rose-300">Parasite</div>
          <div className="text-base font-black font-mono text-white">{current.parasite}%</div>
        </div>
        <div className="p-2.5 rounded-xl bg-indigo-900/80 border border-cyan-500/40">
          <div className="text-[10px] font-mono uppercase text-emerald-300">Power Margin</div>
          <div
            className={`text-base font-black font-mono ${
              current.margin > 25
                ? "text-emerald-300"
                : current.margin > 5
                ? "text-amber-300"
                : "text-rose-400"
            }`}
          >
            {current.margin > 0 ? `+${current.margin}%` : `${current.margin}%`}
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-indigo-900/50 border border-cyan-500/25 text-xs text-slate-200 leading-relaxed flex items-start gap-2">
        {current.margin <= 2 ? (
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
        ) : (
          <TrendingUp className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
        )}
        <div>
          <strong className="text-cyan-300">Pilot Decision Readout:</strong> {speedStatus.detail}
        </div>
      </div>
    </div>
  );
}
