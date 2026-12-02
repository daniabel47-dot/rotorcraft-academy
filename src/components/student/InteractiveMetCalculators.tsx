"use client";

import React, { useState } from "react";
import { Calculator, AlertTriangle, RotateCcw } from "lucide-react";

export function IsaTempCalculator() {
  const [altitudeFt, setAltitudeFt] = useState<number>(7500);
  const [oatC, setOatC] = useState<number>(3);

  const safeAlt = Number.isFinite(altitudeFt) ? Math.max(0, Math.min(45000, altitudeFt)) : 0;
  const safeOat = Number.isFinite(oatC) ? Math.max(-70, Math.min(60, oatC)) : 15;

  const isaTemp = safeAlt >= 36090 ? -56.5 : Number(((safeAlt / 1000) * -2 + 15).toFixed(1));
  const isaDev = Number((safeOat - isaTemp).toFixed(1));
  const devSign = isaDev > 0 ? `+${isaDev}` : `${isaDev}`;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            <span>Interactive ISA Calculator</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Live ISA Temperature &amp; Deviation Tool
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "7,500 ft / +3°C", alt: 7500, oat: 3 },
            { label: "11,500 ft / -15°C", alt: 11500, oat: -15 },
            { label: "5,500 ft / +30°C", alt: 5500, oat: 30 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setAltitudeFt(preset.alt);
                setOatC(preset.oat);
              }}
              className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Altitude (ft AMSL)
          </span>
          <input
            type="number"
            step={500}
            min={0}
            max={45000}
            value={altitudeFt}
            onChange={(e) => setAltitudeFt(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Actual OAT (°C)
          </span>
          <input
            type="number"
            step={1}
            min={-70}
            max={60}
            value={oatC}
            onChange={(e) => setOatC(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">ISA Temp at {safeAlt.toLocaleString()} ft</div>
          <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">
            {isaTemp > 0 ? `+${isaTemp}°C` : `${isaTemp}°C`}
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            ({(safeAlt / 1000).toFixed(1)} × −2°C) + 15°C
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/30">
          <div className="text-[10px] font-mono uppercase text-slate-400">ISA Deviation</div>
          <div
            className={`font-mono text-lg font-black mt-0.5 ${
              isaDev > 0 ? "text-amber-400" : isaDev < 0 ? "text-cyan-300" : "text-emerald-400"
            }`}
          >
            ISA {devSign}°C
          </div>
          <div className="text-[10px] text-slate-300 mt-0.5">
            {isaDev > 0
              ? `${isaDev}°C warmer than standard (reduced rotor performance)`
              : isaDev < 0
              ? `${Math.abs(isaDev)}°C colder than standard (altimeter overreads)`
              : "Exact International Standard Atmosphere conditions"}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AltimetryCalculator() {
  // Preloaded with the Rand Airport (FAGM) worked example
  const [elevationFt, setElevationFt] = useState<number>(5480);
  const [qnhHpa, setQnhHpa] = useState<number>(1018);
  const [oatC, setOatC] = useState<number>(38);

  const safeElev = Number.isFinite(elevationFt) ? Math.max(0, Math.min(25000, elevationFt)) : 0;
  const safeQnh = Number.isFinite(qnhHpa) ? Math.max(940, Math.min(1060, qnhHpa)) : 1013;
  const safeOat = Number.isFinite(oatC) ? Math.max(-50, Math.min(55, oatC)) : 15;

  const hpaDiff = 1013 - safeQnh; // QNH > 1013 -> negative (subtract); QNH < 1013 -> positive (add)
  const pressureAlt = Math.round(safeElev + hpaDiff * 30);
  const isaTempAtPa = Number(((pressureAlt / 1000) * -2 + 15).toFixed(1));
  const isaDev = Number((safeOat - isaTempAtPa).toFixed(1));
  const densityAlt = Math.round(pressureAlt + isaDev * 120);

  const isaTempAtIndicated = Number(((safeElev / 1000) * -2 + 15).toFixed(1));
  const indicatedIsaDev = Number((safeOat - isaTempAtIndicated).toFixed(1));
  const trueAltCorrection = Math.round(4 * (safeElev / 1000) * indicatedIsaDev);
  const trueAlt = Math.round(safeElev + trueAltCorrection);

  const isHighDa = densityAlt - pressureAlt >= 1500;
  const isOverreading = trueAlt < safeElev - 150;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            <span>Interactive Flight-Planning Altimetry Lab</span>
          </div>
          <h4 className="text-sm font-black text-white mt-0.5">
            Pressure Altitude, Density Altitude &amp; True Altitude Calculator
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setElevationFt(5480);
              setQnhHpa(1018);
              setOatC(38);
            }}
            className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>FAGM Hot Day</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setElevationFt(8000);
              setQnhHpa(1013);
              setOatC(-16);
            }}
            className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer"
          >
            Cold 8,000 ft
          </button>
          <button
            type="button"
            onClick={() => {
              setElevationFt(0);
              setQnhHpa(1013);
              setOatC(15);
            }}
            className="px-2 py-1 rounded-md bg-indigo-950 hover:bg-indigo-800 border border-indigo-700 text-[10px] font-mono font-semibold text-cyan-300 transition-colors cursor-pointer"
          >
            ISA Sea Level
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Elevation / Indicated Alt (ft)
          </span>
          <input
            type="number"
            step={100}
            min={0}
            max={25000}
            value={elevationFt}
            onChange={(e) => setElevationFt(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-300">
            Local QNH (hPa)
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
            Actual OAT (°C)
          </span>
          <input
            type="number"
            step={1}
            min={-50}
            max={55}
            value={oatC}
            onChange={(e) => setOatC(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-700 text-white font-mono text-xs font-bold focus:outline-none focus:border-cyan-400"
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-800">
          <div className="text-[10px] font-mono uppercase text-slate-400">Pressure Altitude</div>
          <div className="font-mono text-lg font-black text-cyan-400 mt-0.5">
            {pressureAlt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            {safeElev} {hpaDiff >= 0 ? "+" : "−"} ({Math.abs(hpaDiff)} × 30)
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-amber-500/30">
          <div className="text-[10px] font-mono uppercase text-slate-400">Density Altitude</div>
          <div
            className={`font-mono text-lg font-black mt-0.5 ${
              isHighDa ? "text-amber-400" : "text-emerald-400"
            }`}
          >
            {densityAlt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            ISA {isaDev >= 0 ? `+${isaDev}` : isaDev}°C ({isaDev >= 0 ? "+" : ""}{Math.round(isaDev * 120)} ft)
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-950/80 border border-cyan-500/30">
          <div className="text-[10px] font-mono uppercase text-slate-400">True Altitude (Temp Corr.)</div>
          <div
            className={`font-mono text-lg font-black mt-0.5 ${
              isOverreading ? "text-rose-400" : "text-cyan-300"
            }`}
          >
            {trueAlt.toLocaleString()} ft
          </div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">
            {trueAltCorrection >= 0 ? `+${trueAltCorrection}` : trueAltCorrection} ft vs Indicated
          </div>
        </div>
      </div>

      {(isHighDa || isOverreading) && (
        <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            {isHighDa && (
              <span>
                <strong>High Density Altitude Alert:</strong> Helicopter hover ceiling, climb rate, and takeoff performance will behave as if at{" "}
                <strong className="font-mono">{densityAlt.toLocaleString()} ft</strong>.{" "}
              </span>
            )}
            {isOverreading && (
              <span>
                <strong>Hot-to-Cold Warning:</strong> Cold air compresses pressure levels — your altimeter is overreading by{" "}
                <strong className="font-mono">{Math.abs(trueAltCorrection)} ft</strong>.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
