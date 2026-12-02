"use client";

import React, { useState } from "react";
import { Gauge, AlertTriangle, CheckCircle2, Ruler, Wind } from "lucide-react";

/**
 * Interactive Ground & Circuit Density Altitude Lab
 * Preloaded with the Rand Airport (FAGM) worked scenario (5,480 ft, QNH 1018 hPa, OAT +38°C, 800 ft circuit).
 */
export function CircuitDensityAltitudeLab() {
  const [elevationFt, setElevationFt] = useState<number>(5480);
  const [qnhHpa, setQnhHpa] = useState<number>(1018);
  const [oatC, setOatC] = useState<number>(38);
  const [circuitAglFt, setCircuitAglFt] = useState<number>(800);

  const safeElev = Number.isFinite(elevationFt) ? Math.max(0, Math.min(15000, elevationFt)) : 5480;
  const safeQnh = Number.isFinite(qnhHpa) ? Math.max(940, Math.min(1060, qnhHpa)) : 1013;
  const safeOat = Number.isFinite(oatC) ? Math.max(-40, Math.min(55, oatC)) : 15;
  const safeCircuit = Number.isFinite(circuitAglFt) ? Math.max(0, Math.min(3000, circuitAglFt)) : 800;

  // Step 1: Pressure Altitude (30 ft per hPa from 1013 hPa QNE)
  const pressureDiffHpa = safeQnh - 1013;
  const pressureCorrectionFt = Math.round(pressureDiffHpa * 30);
  const pressureAltFt = safeElev - pressureCorrectionFt;

  // Step 2: ISA Temp at Pressure Altitude
  const isaTempExact = (pressureAltFt / 1000) * -2 + 15;
  const isaTempRounded = Number(isaTempExact.toFixed(1));

  // Step 3: ISA Deviation
  const isaDev = Number((safeOat - isaTempExact).toFixed(1));

  // Step 4 & 5: Ground Density Altitude & Circuit Density Altitude
  const tempCorrFt = Math.round(isaDev * 120);
  const groundDaFt = pressureAltFt + tempCorrFt;
  const circuitIndicatedAmslFt = safeElev + safeCircuit;
  const circuitDaFt = groundDaFt + safeCircuit;

  const isHighDa = groundDaFt >= 7500 || isaDev >= 15;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5" />
            <span>Interactive Density Altitude &amp; Circuit Performance Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Ground DA vs. Circuit DA Impact Calculator
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "Rand FAGM Hot (+38°C)", elev: 5480, qnh: 1018, oat: 38, cir: 800 },
            { label: "Bloemfontein (+32°C)", elev: 4458, qnh: 1016, oat: 32, cir: 800 },
            { label: "Cape Town ISA", elev: 151, qnh: 1013, oat: 15, cir: 800 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setElevationFt(preset.elev);
                setQnhHpa(preset.qnh);
                setOatC(preset.oat);
                setCircuitAglFt(preset.cir);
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
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Field Elev (ft)
          </span>
          <input
            type="number"
            step={100}
            min={0}
            max={15000}
            value={elevationFt}
            onChange={(e) => setElevationFt(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            QNH (hPa)
          </span>
          <input
            type="number"
            step={1}
            min={940}
            max={1060}
            value={qnhHpa}
            onChange={(e) => setQnhHpa(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            OAT (°C)
          </span>
          <input
            type="number"
            step={1}
            min={-40}
            max={55}
            value={oatC}
            onChange={(e) => setOatC(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Circuit (ft AGL)
          </span>
          <input
            type="number"
            step={100}
            min={0}
            max={3000}
            value={circuitAglFt}
            onChange={(e) => setCircuitAglFt(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      {/* Results Grid */}
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">1. Pressure Alt</div>
          <div className="font-mono text-base font-black text-white mt-0.5">
            {pressureAltFt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            {pressureDiffHpa >= 0 ? `−${pressureCorrectionFt} ft` : `+${Math.abs(pressureCorrectionFt)} ft`}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">2. ISA Deviation</div>
          <div
            className={`font-mono text-base font-black mt-0.5 ${
              isaDev > 0 ? "text-amber-400" : "text-cyan-300"
            }`}
          >
            ISA {isaDev >= 0 ? `+${isaDev}` : isaDev}°C
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            ISA Temp: {isaTempRounded}°C
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/40">
          <div className="text-[10px] font-mono uppercase text-cyan-300">3. Ground DA</div>
          <div className="font-mono text-base font-black text-cyan-400 mt-0.5">
            {groundDaFt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            PA {tempCorrFt >= 0 ? `+ ${tempCorrFt.toLocaleString()}` : `− ${Math.abs(tempCorrFt).toLocaleString()}`} ft
          </div>
        </div>

        <div
          className={`p-3 rounded-xl bg-indigo-950/80 border ${
            isHighDa ? "border-rose-500/60" : "border-emerald-500/40"
          }`}
        >
          <div className="text-[10px] font-mono uppercase text-slate-300">
            4. Circuit DA ({safeCircuit} ft)
          </div>
          <div
            className={`font-mono text-base font-black mt-0.5 ${
              isHighDa ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {circuitDaFt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            Indicated: {circuitIndicatedAmslFt.toLocaleString()} ft AMSL
          </div>
        </div>
      </div>

      {isHighDa ? (
        <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-400/50 text-xs text-rose-100 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-300 flex-shrink-0 mt-0.5" />
          <span>
            <strong>High Density Altitude (&ldquo;Silent Killer&rdquo;):</strong> Although the altimeter reads{" "}
            <span className="font-mono font-bold">{pressureAltFt.toLocaleString()} ft</span> at 1013 hPa on the ground,
            engine power and rotor lift perform as if at{" "}
            <span className="font-mono font-bold">{groundDaFt.toLocaleString()} ft</span> (and{" "}
            <span className="font-mono font-bold">{circuitDaFt.toLocaleString()} ft</span> in a{" "}
            {safeCircuit} ft AGL circuit). Verify HIGE/HOGE and climb margins before departure.
          </span>
        </div>
      ) : (
        <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
          <span>
            Moderate density altitude envelope — still confirm POH HIGE/HOGE gross mass limits before takeoff.
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Interactive Runway Slope, Declared Distances & Wind Component / Tailwind (>90°) Inverter Lab
 */
export function RunwaySlopeAndWindLab() {
  const [mode, setMode] = useState<"slope" | "wind">("slope");

  // Slope state (preloaded with Imperial RWY 10/28 example)
  const [depElevFt, setDepElevFt] = useState<number>(2050);
  const [farElevFt, setFarElevFt] = useState<number>(2095);
  const [rwyLength, setRwyLength] = useState<number>(5800);
  const [lengthUnit, setLengthUnit] = useState<"ft" | "m">("ft");
  const [stopwayFt, setStopwayFt] = useState<number>(0);
  const [clearwayFt, setClearwayFt] = useState<number>(0);

  // Wind component state (preloaded with Tailwind >90° example: RWY 35 / 350°, Wind 110° → 120° relative)
  const [rwyDesignator, setRwyDesignator] = useState<number>(35);
  const [windDirDeg, setWindDirDeg] = useState<number>(110);
  const [windSpeedKt, setWindSpeedKt] = useState<number>(20);

  // Slope calculations (uses exact 0.305 m/ft constant from syllabus)
  const safeDep = Number.isFinite(depElevFt) ? depElevFt : 0;
  const safeFar = Number.isFinite(farElevFt) ? farElevFt : 0;
  const safeLen = Number.isFinite(rwyLength) ? Math.max(100, rwyLength) : 1000;
  const lengthInFeet = lengthUnit === "m" ? safeLen / 0.305 : safeLen;
  const elevDiffFt = safeFar - safeDep;
  const slopePct = (Math.abs(elevDiffFt) / lengthInFeet) * 100;
  const slopeType =
    Math.abs(elevDiffFt) < 0.1 ? "Level" : elevDiffFt > 0 ? "Upslope" : "Downslope";

  const toraFt = Math.round(lengthInFeet);
  const asdaFt = toraFt + Math.max(0, Math.round(stopwayFt || 0));
  const maxClearway = Math.round(toraFt * 0.5);
  const appliedClearway = Math.min(maxClearway, Math.max(0, Math.round(clearwayFt || 0)));
  const todaFt = toraFt + appliedClearway;

  // Wind component calculations
  const safeRwyNum = Number.isFinite(rwyDesignator)
    ? Math.max(1, Math.min(36, Math.round(rwyDesignator)))
    : 36;
  const rwyHeading = safeRwyNum * 10;
  const safeWindDir = Number.isFinite(windDirDeg) ? ((windDirDeg % 360) + 360) % 360 : 0;
  const safeWindKt = Number.isFinite(windSpeedKt) ? Math.max(0, Math.min(100, windSpeedKt)) : 0;

  let rawDiff = Math.abs(safeWindDir - rwyHeading);
  if (rawDiff > 180) rawDiff = 360 - rawDiff;
  const relRad = (rawDiff * Math.PI) / 180;
  const headTailKt = safeWindKt * Math.cos(relRad); // + Headwind, - Tailwind
  const crosswindKt = safeWindKt * Math.sin(relRad);
  const isTailwind = rawDiff > 90;
  const invertedLookupAngle = isTailwind ? rawDiff - 90 : rawDiff;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            {mode === "slope" ? <Ruler className="w-3.5 h-3.5" /> : <Wind className="w-3.5 h-3.5" />}
            <span>Interactive Aerodrome Planning Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            {mode === "slope"
              ? "Runway Slope (%) & Declared Distances (TORA / TODA / ASDA)"
              : "Runway Wind Components & Tailwind (>90°) Table Inverter"}
          </h4>
        </div>

        <div className="inline-flex rounded-lg bg-indigo-950 p-0.5 border border-indigo-800">
          <button
            type="button"
            onClick={() => setMode("slope")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              mode === "slope"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Runway Slope
          </button>
          <button
            type="button"
            onClick={() => setMode("wind")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              mode === "wind"
                ? "bg-cyan-500 text-indigo-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Wind Components
          </button>
        </div>
      </div>

      {mode === "slope" ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDepElevFt(2050);
                setFarElevFt(2095);
                setRwyLength(5800);
                setLengthUnit("ft");
                setStopwayFt(200);
                setClearwayFt(400);
              }}
              className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 cursor-pointer"
            >
              RWY 10 Imperial (0.78% Up)
            </button>
            <button
              type="button"
              onClick={() => {
                setDepElevFt(3500);
                setFarElevFt(3420);
                setRwyLength(800);
                setLengthUnit("m");
                setStopwayFt(0);
                setClearwayFt(0);
              }}
              className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 cursor-pointer"
            >
              RWY 12 Metric 800m (3.05% Down)
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Departure Threshold (ft)
              </span>
              <input
                type="number"
                value={depElevFt}
                onChange={(e) => setDepElevFt(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Far Threshold (ft)
              </span>
              <input
                type="number"
                value={farElevFt}
                onChange={(e) => setFarElevFt(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>

            <div className="space-y-1 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300 block">
                Runway Length
              </span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={100}
                  value={rwyLength}
                  onChange={(e) => setRwyLength(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => setLengthUnit(lengthUnit === "ft" ? "m" : "ft")}
                  className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-mono text-xs font-black cursor-pointer"
                >
                  {lengthUnit}
                </button>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/40">
              <div className="text-[10px] font-mono uppercase text-slate-400">Runway Slope</div>
              <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">
                {slopePct.toFixed(2)}% {slopeType}
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                Δ{Math.abs(elevDiffFt)} ft ÷ {lengthInFeet.toFixed(1)} ft
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
              <div className="text-[10px] font-mono uppercase text-slate-400">TORA / ASDA / TODA</div>
              <div className="font-mono text-xs font-black text-white mt-1 space-y-0.5">
                <div>TORA: {toraFt.toLocaleString()} ft</div>
                <div>ASDA: {asdaFt.toLocaleString()} ft · TODA: {todaFt.toLocaleString()} ft</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-950/80 border border-amber-400/30 text-xs text-amber-100">
              <span className="font-mono text-[10px] uppercase font-bold text-amber-300 block mb-0.5">
                Performance Impact
              </span>
              {slopeType === "Upslope"
                ? "Increases takeoff distance (accelerating against gravity)."
                : slopeType === "Downslope"
                ? "Increases landing roll (gravity accelerates groundspeed & momentum)."
                : "Zero gradient effect on takeoff or landing roll."}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: "RWY 35 Tailwind 120° Rel", rwy: 35, wd: 110, ws: 20 },
              { label: "RWY 04 Head/Cross (30°)", rwy: 4, wd: 70, ws: 18 },
              { label: "RWY 29 Direct X-Wind (90°)", rwy: 29, wd: 200, ws: 15 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setRwyDesignator(preset.rwy);
                  setWindDirDeg(preset.wd);
                  setWindSpeedKt(preset.ws);
                }}
                className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Runway Number (01–36)
              </span>
              <input
                type="number"
                min={1}
                max={36}
                value={rwyDesignator}
                onChange={(e) => setRwyDesignator(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Wind Direction (°M)
              </span>
              <input
                type="number"
                min={0}
                max={360}
                value={windDirDeg}
                onChange={(e) => setWindDirDeg(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
                Wind Speed (kt)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={windSpeedKt}
                onChange={(e) => setWindSpeedKt(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                RWY {String(safeRwyNum).padStart(2, "0")} ({String(rwyHeading).padStart(3, "0")}°M)
              </div>
              <div className="font-mono text-lg font-black text-white mt-0.5">
                {Math.round(rawDiff)}° Relative
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                {isTailwind ? "Tailwind (>90° Inversion)" : "Headwind Sector (≤90°)"}
              </div>
            </div>

            <div
              className={`p-3 rounded-xl bg-indigo-950/80 border ${
                isTailwind ? "border-rose-500/50" : "border-emerald-500/40"
              }`}
            >
              <div className="text-[10px] font-mono uppercase text-slate-400">
                {isTailwind ? "Tailwind Component (TWC)" : "Headwind Component (HWC)"}
              </div>
              <div
                className={`font-mono text-lg font-black mt-0.5 ${
                  isTailwind ? "text-rose-400" : "text-emerald-400"
                }`}
              >
                {Math.abs(headTailKt).toFixed(1)} kt
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/40">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Crosswind Component (XWC)
              </div>
              <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">
                {crosswindKt.toFixed(1)} kt
              </div>
            </div>
          </div>

          {isTailwind && (
            <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-400/40 text-xs text-amber-100">
              <strong>Special Tailwind Table Procedure (&gt; 90°):</strong> Subtract 90° ({Math.round(rawDiff)}° − 90° ={" "}
              <span className="font-mono font-bold">{Math.round(invertedLookupAngle)}°</span>), enter the{" "}
              <span className="font-mono font-bold">{Math.round(invertedLookupAngle)}°</span> column, and{" "}
              <strong>invert outputs</strong>: read the Headwind line as <strong>XWC ({crosswindKt.toFixed(1)} kt)</strong> and the
              Crosswind line as <strong>TWC ({Math.abs(headTailKt).toFixed(1)} kt)</strong>.
            </div>
          )}
        </>
      )}
    </div>
  );
}
