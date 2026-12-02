"use client";

import React, { useState } from "react";
import { Compass, Clock, Map as MapIcon, Wind, AlertTriangle, CheckCircle2 } from "lucide-react";

function normalizeHeading(deg: number): number {
  const mod = ((Math.round(deg) % 360) + 360) % 360;
  return mod === 0 ? 360 : mod;
}

function formatHdg(deg: number): string {
  return `${String(normalizeHeading(deg)).padStart(3, "0")}°`;
}

function formatHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function parseHHMM(val: string): number {
  const [hStr, mStr] = val.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/**
 * Interactive True ↔ Magnetic ↔ Compass Heading Converter
 * Applies Variation West = Magnetic Best (+), East = Least (-),
 * Deviation West = Compass Best (+), East = Least (-),
 * and flags the 5° mandatory compass swing limit.
 */
export function CompassHeadingCalculator() {
  const [trueHeading, setTrueHeading] = useState<number>(90);
  const [varDeg, setVarDeg] = useState<number>(20);
  const [varDir, setVarDir] = useState<"W" | "E">("W");
  const [devDeg, setDevDeg] = useState<number>(2);
  const [devDir, setDevDir] = useState<"W" | "E">("E");

  const safeTrue = Number.isFinite(trueHeading) ? normalizeHeading(trueHeading) : 360;
  const safeVar = Number.isFinite(varDeg) ? Math.max(0, Math.min(45, Math.abs(varDeg))) : 0;
  const safeDev = Number.isFinite(devDeg) ? Math.max(0, Math.min(15, Math.abs(devDeg))) : 0;

  const magHeading = normalizeHeading(safeTrue + (varDir === "W" ? safeVar : -safeVar));
  const compassHeading = normalizeHeading(magHeading + (devDir === "W" ? safeDev : -safeDev));
  const exceedsSwingLimit = safeDev > 5;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Interactive Compass Conversion Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            True → Magnetic → Compass Converter
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "Rand / JHB (20°W)", hdg: 90, v: 20, vd: "W" as const, d: 2, dd: "E" as const },
            { label: "Cape Town (25°W)", hdg: 180, v: 25, vd: "W" as const, d: 1, dd: "W" as const },
            { label: "Swing Alert (6°W Dev)", hdg: 360, v: 20, vd: "W" as const, d: 6, dd: "W" as const },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setTrueHeading(preset.hdg);
                setVarDeg(preset.v);
                setVarDir(preset.vd);
                setDevDeg(preset.d);
                setDevDir(preset.dd);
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
            True Heading / Track (°T)
          </span>
          <input
            type="number"
            min={1}
            max={360}
            value={trueHeading}
            onChange={(e) => setTrueHeading(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300 block">
            Magnetic Variation (°)
          </span>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={0}
              max={45}
              value={varDeg}
              onChange={(e) => setVarDeg(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => setVarDir(varDir === "W" ? "E" : "W")}
              className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-mono text-xs font-black cursor-pointer flex-shrink-0"
              title="Toggle West / East variation"
            >
              {varDir}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300 block">
            Compass Deviation (°)
          </span>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={0}
              max={15}
              value={devDeg}
              onChange={(e) => setDevDeg(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => setDevDir(devDir === "W" ? "E" : "W")}
              className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-mono text-xs font-black cursor-pointer flex-shrink-0"
              title="Toggle West / East deviation"
            >
              {devDir}
            </button>
          </div>
        </div>
      </div>

      {/* Output Chain */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">1. True Direction</div>
          <div className="font-mono text-lg font-black text-white mt-0.5">{formatHdg(safeTrue)} T</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Measured from chart meridian</div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/30">
          <div className="text-[10px] font-mono uppercase text-slate-400">2. Magnetic Heading</div>
          <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">{formatHdg(magHeading)} M</div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            {formatHdg(safeTrue)} {varDir === "W" ? `+ ${safeVar}° (West Best)` : `− ${safeVar}° (East Least)`}
          </div>
        </div>

        <div
          className={`p-3 rounded-xl bg-indigo-950/80 border ${
            exceedsSwingLimit ? "border-rose-500/60" : "border-emerald-500/40"
          }`}
        >
          <div className="text-[10px] font-mono uppercase text-slate-400">3. Compass Heading</div>
          <div
            className={`font-mono text-lg font-black mt-0.5 ${
              exceedsSwingLimit ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {formatHdg(compassHeading)} C
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            {formatHdg(magHeading)} {devDir === "W" ? `+ ${safeDev}° (West Best)` : `− ${safeDev}° (East Least)`}
          </div>
        </div>
      </div>

      {exceedsSwingLimit ? (
        <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-400/50 text-xs text-rose-100 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-300 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Mandatory Compass Swing Required:</strong> Deviation of{" "}
            <span className="font-mono font-bold">{safeDev}°{devDir}</span> exceeds the maximum allowable{" "}
            <span className="font-mono font-bold">5°</span> technical limit. The magnetic compass must be swung and recalibrated.
          </span>
        </div>
      ) : (
        <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
          <span>
            Deviation ({safeDev}°{devDir}) is within the ≤ 5° allowable compass limit.
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Interactive Aviation Time Bridge (LMT ↔ UTC ↔ ST) & Legal Day/Night Calculator
 */
export function AviationTimeCalculator() {
  const [lonDeg, setLonDeg] = useState<number>(28);
  const [lonDir, setLonDir] = useState<"E" | "W">("E");
  const [utcTime, setUtcTime] = useState<string>("08:00");
  const [stOffsetHrs, setStOffsetHrs] = useState<number>(2);

  // Legal Day / Night inputs (in local SAST or UTC)
  const [sunriseStr, setSunriseStr] = useState<string>("06:15");
  const [sunsetStr, setSunsetStr] = useState<string>("17:45");

  const safeLon = Number.isFinite(lonDeg) ? Math.max(0, Math.min(180, Math.abs(lonDeg))) : 0;
  const safeStOffset = Number.isFinite(stOffsetHrs) ? Math.max(-12, Math.min(14, stOffsetHrs)) : 2;

  const arcMinutes = Math.round(safeLon * 4); // 15° = 60 min → 1° = 4 min
  const arcH = Math.floor(arcMinutes / 60);
  const arcM = arcMinutes % 60;

  const utcMin = parseHHMM(utcTime);
  const lmtMin = utcMin + (lonDir === "E" ? arcMinutes : -arcMinutes);
  const stMin = utcMin + Math.round(safeStOffset * 60);

  const sunriseMin = parseHHMM(sunriseStr);
  const sunsetMin = parseHHMM(sunsetStr);
  const legalDayStart = formatHHMM(sunriseMin - 15);
  const legalDayEnd = formatHHMM(sunsetMin + 15);

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Interactive Time &amp; Legal Day/Night Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            LMT ↔ UTC ↔ Standard Time Bridge (15° = 1 hr)
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "Johannesburg (28°E)", lon: 28, dir: "E" as const, offset: 2 },
            { label: "Cape Town (18°E)", lon: 18, dir: "E" as const, offset: 2 },
            { label: "Durban (31°E)", lon: 31, dir: "E" as const, offset: 2 },
            { label: "Prime Meridian (0°)", lon: 0, dir: "E" as const, offset: 0 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setLonDeg(preset.lon);
                setLonDir(preset.dir);
                setStOffsetHrs(preset.offset);
              }}
              className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300 block">
            Longitude (°)
          </span>
          <div className="flex gap-1.5">
            <input
              type="number"
              min={0}
              max={180}
              value={lonDeg}
              onChange={(e) => setLonDeg(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => setLonDir(lonDir === "E" ? "W" : "E")}
              className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-mono text-xs font-black cursor-pointer flex-shrink-0"
            >
              {lonDir}
            </button>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Reference UTC (Z)
          </span>
          <input
            type="time"
            value={utcTime}
            onChange={(e) => setUtcTime(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Standard Time Offset (hrs)
          </span>
          <input
            type="number"
            min={-12}
            max={14}
            step={1}
            value={stOffsetHrs}
            onChange={(e) => setStOffsetHrs(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      {/* Mandatory UTC Bridge Output */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Local Mean Time (LMT)</div>
          <div className="font-mono text-lg font-black text-cyan-300 mt-0.5">{formatHHMM(lmtMin)} LMT</div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            Arc: {safeLon}°{lonDir} = {lonDir === "E" ? "+" : "−"}{arcH}h {String(arcM).padStart(2, "0")}m
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950 border border-cyan-400/50">
          <div className="text-[10px] font-mono uppercase text-cyan-400 font-bold">UTC Bridge (Always First)</div>
          <div className="font-mono text-lg font-black text-white mt-0.5">{formatHHMM(utcMin)} UTC</div>
          <div className="text-[10px] text-slate-300 mt-0.5">Prime Meridian (000° E/W)</div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-emerald-500/40">
          <div className="text-[10px] font-mono uppercase text-slate-400">
            Standard Time ({safeStOffset === 2 ? "SAST" : "ST"})
          </div>
          <div className="font-mono text-lg font-black text-emerald-400 mt-0.5">{formatHHMM(stMin)} ST</div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            UTC {safeStOffset >= 0 ? `+${safeStOffset}` : safeStOffset}h
          </div>
        </div>
      </div>

      {/* Legal Day / Night Window Calculator */}
      <div className="pt-3 border-t border-indigo-800/80 space-y-2.5">
        <div className="text-[10px] font-mono uppercase font-bold tracking-wider text-amber-300">
          SACAA Legal Day / Night Window Calculator (±15 min Rule)
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-300">Published Sunrise</span>
            <input
              type="time"
              value={sunriseStr}
              onChange={(e) => setSunriseStr(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-300">Published Sunset</span>
            <input
              type="time"
              value={sunsetStr}
              onChange={(e) => setSunsetStr(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-amber-400"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-100">
            <span className="font-mono text-[10px] uppercase font-bold block text-amber-300">
              Legal Day (VFR Day)
            </span>
            <span className="font-mono font-black text-sm">
              {legalDayStart} → {legalDayEnd}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-indigo-950 border border-indigo-700 text-slate-200">
            <span className="font-mono text-[10px] uppercase font-bold block text-cyan-300">
              Legal Night (Night Rating Required)
            </span>
            <span className="font-mono font-black text-sm">
              {legalDayEnd} → {legalDayStart}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive Chart Scale & Minimum Terrain Clearance Calculator
 */
export function ChartScaleCalculator() {
  const [scaleDenom, setScaleDenom] = useState<number>(500000);
  const [chartCm, setChartCm] = useState<number>(10);
  const [highestTerrainFt, setHighestTerrainFt] = useState<number>(5400);

  const safeScale = Number.isFinite(scaleDenom) ? Math.max(10000, Math.min(10000000, scaleDenom)) : 500000;
  const safeCm = Number.isFinite(chartCm) ? Math.max(0.1, Math.min(200, chartCm)) : 10;
  const safeTerrain = Number.isFinite(highestTerrainFt) ? Math.max(0, Math.min(20000, highestTerrainFt)) : 0;

  const earthCm = safeCm * safeScale;
  const earthKm = earthCm / 100000;
  const earthNm = earthCm / 185200;
  const earthFt = earthNm * 6080;

  const clearanceRequired = safeTerrain > 5000 ? 2000 : 1000;
  const minSafeAlt = safeTerrain + clearanceRequired;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <MapIcon className="w-3.5 h-3.5" />
            <span>Interactive Chart Scale &amp; Clearance Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Scale = Chart Length ÷ Earth Distance
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "1:250,000 (Tactical)", denom: 250000 },
            { label: "1:500,000 (SA Aero)", denom: 500000 },
            { label: "1:1,000,000 (WAC)", denom: 1000000 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setScaleDenom(preset.denom)}
              className={`px-2 py-1 rounded-md border text-[10px] font-mono font-semibold transition-colors cursor-pointer ${
                safeScale === preset.denom
                  ? "bg-cyan-500 text-indigo-950 border-cyan-400 font-bold"
                  : "bg-indigo-950 hover:bg-indigo-800 border-indigo-700 text-cyan-300"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Chart Scale (1 : X)
          </span>
          <input
            type="number"
            step={50000}
            min={10000}
            max={10000000}
            value={scaleDenom}
            onChange={(e) => setScaleDenom(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Measured Chart Length (cm)
          </span>
          <input
            type="number"
            step={0.5}
            min={0.1}
            max={200}
            value={chartCm}
            onChange={(e) => setChartCm(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/40">
          <div className="text-[10px] font-mono uppercase text-slate-400">Ground Distance (nm)</div>
          <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">{earthNm.toFixed(1)} nm</div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">1 nm = 185,200 cm</div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Ground Distance (km)</div>
          <div className="font-mono text-lg font-black text-white mt-0.5">{earthKm.toFixed(2)} km</div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">1 nm = 1.852 km</div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Ground Distance (ft)</div>
          <div className="font-mono text-lg font-black text-emerald-400 mt-0.5">
            {Math.round(earthFt).toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">1 nm = 6,080 ft</div>
        </div>
      </div>

      {/* Terrain Clearance Checker */}
      <div className="pt-3 border-t border-indigo-800/80 grid sm:grid-cols-2 gap-3 items-center">
        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-amber-300">
            Highest Terrain / Obstacle (ft MSL)
          </span>
          <input
            type="number"
            step={100}
            min={0}
            max={20000}
            value={highestTerrainFt}
            onChange={(e) => setHighestTerrainFt(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-amber-400"
          />
        </label>

        <div className="p-3 rounded-xl bg-indigo-950 border border-amber-400/40">
          <div className="text-[10px] font-mono uppercase text-amber-300 font-bold">
            Minimum Flight Altitude ({safeTerrain > 5000 ? "> 5,000 ft → +2,000 ft" : "≤ 5,000 ft → +1,000 ft"})
          </div>
          <div className="font-mono text-lg font-black text-white mt-0.5">
            {minSafeAlt.toLocaleString()} ft AMSL
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive E6-B Triangle of Velocities & Wind Drift Solver
 */
export function WindTriangleCalculator() {
  const [trueTrack, setTrueTrack] = useState<number>(90);
  const [tas, setTas] = useState<number>(100);
  const [windDir, setWindDir] = useState<number>(45);
  const [windSpeed, setWindSpeed] = useState<number>(20);

  const safeTrack = Number.isFinite(trueTrack) ? normalizeHeading(trueTrack) : 90;
  const safeTas = Number.isFinite(tas) ? Math.max(40, Math.min(350, tas)) : 100;
  const safeWindDir = Number.isFinite(windDir) ? normalizeHeading(windDir) : 360;
  const safeWindSpd = Number.isFinite(windSpeed) ? Math.max(0, Math.min(120, windSpeed)) : 0;

  // Angle between wind-from direction and desired true track
  const relRad = ((safeWindDir - safeTrack) * Math.PI) / 180;
  const headwindComp = safeWindSpd * Math.cos(relRad); // + = Headwind, - = Tailwind
  const crosswindComp = safeWindSpd * Math.sin(relRad); // + = Wind from RIGHT, - = Wind from LEFT

  const sinWca = Math.max(-0.99, Math.min(0.99, crosswindComp / safeTas));
  const wcaRad = Math.asin(sinWca);
  const wcaDeg = (wcaRad * 180) / Math.PI;
  const requiredHeading = normalizeHeading(safeTrack + wcaDeg);
  const groundSpeed = Math.max(0, safeTas * Math.cos(wcaRad) - headwindComp);

  // If wind is from the left (crosswindComp < 0), aircraft drifts RIGHT; heading steers LEFT into wind.
  const absWca = Math.abs(wcaDeg);
  const driftLabel =
    absWca < 0.5
      ? "Zero Drift (Direct Head/Tailwind)"
      : crosswindComp < 0
      ? `Wind from LEFT → ${absWca.toFixed(1)}° Right Drift (Steer ${absWca.toFixed(1)}° Left into wind)`
      : `Wind from RIGHT → ${absWca.toFixed(1)}° Left Drift (Steer ${absWca.toFixed(1)}° Right into wind)`;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5" />
            <span>Interactive E6-B Triangle of Velocities Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Live Heading, Drift &amp; Groundspeed Solver
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "R44 Left Crosswind", trk: 90, t: 110, wd: 30, ws: 20 },
            { label: "R22 Headwind Leg", trk: 180, t: 85, wd: 200, ws: 18 },
            { label: "Tailwind Cruise", trk: 270, t: 100, wd: 60, ws: 15 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setTrueTrack(preset.trk);
                setTas(preset.t);
                setWindDir(preset.wd);
                setWindSpeed(preset.ws);
              }}
              className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">True Track (°T)</span>
          <input
            type="number"
            min={1}
            max={360}
            value={trueTrack}
            onChange={(e) => setTrueTrack(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">TAS (kt)</span>
          <input
            type="number"
            min={40}
            max={350}
            value={tas}
            onChange={(e) => setTas(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">Wind From (°T)</span>
          <input
            type="number"
            min={1}
            max={360}
            value={windDir}
            onChange={(e) => setWindDir(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">Wind Speed (kt)</span>
          <input
            type="number"
            min={0}
            max={120}
            value={windSpeed}
            onChange={(e) => setWindSpeed(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      {/* Solved Triangle Vectors */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/40">
          <div className="text-[10px] font-mono uppercase text-slate-400">Required True Heading</div>
          <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">
            {formatHdg(requiredHeading)} T
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            WCA: {wcaDeg >= 0 ? `+${wcaDeg.toFixed(1)}°` : `${wcaDeg.toFixed(1)}°`}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-emerald-500/40">
          <div className="text-[10px] font-mono uppercase text-slate-400">Groundspeed (GS)</div>
          <div className="font-mono text-lg font-black text-emerald-400 mt-0.5">
            {Math.round(groundSpeed)} kt
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            {headwindComp >= 0.5
              ? `Headwind (HWC): −${Math.round(headwindComp)} kt`
              : headwindComp <= -0.5
              ? `Tailwind (TWC): +${Math.round(Math.abs(headwindComp))} kt`
              : "Direct Crosswind (0 kt HWC/TWC)"}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Crosswind Component</div>
          <div className="font-mono text-lg font-black text-amber-300 mt-0.5">
            {Math.round(Math.abs(crosswindComp))} kt
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            {Math.abs(crosswindComp) < 0.5
              ? "Aligned with Track"
              : crosswindComp < 0
              ? "From Port (Left)"
              : "From Starboard (Right)"}
          </div>
        </div>
      </div>

      <div className="p-2.5 rounded-lg bg-indigo-950/90 border border-indigo-800 text-xs text-cyan-100 font-mono">
        {driftLabel}
      </div>
    </div>
  );
}
