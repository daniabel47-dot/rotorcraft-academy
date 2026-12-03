"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  RECOMMENDED_STUDY_SEQUENCE,
  SubjectOverviewContent,
  SubjectOverviewSection,
  SubjectOverviewStore,
  getSubjectOverviewMeta,
} from "@/lib/data/subjectOverviews";
import type { MandatorySubjectCode } from "@/types";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";

const CALCULATOR_OPTIONS: {
  value: NonNullable<SubjectOverviewSection["interactiveCalculator"]> | "";
  label: string;
}[] = [
  { value: "", label: "None" },
  { value: "ISA_TEMP", label: "MET · ISA Temperature Deviation Calculator" },
  { value: "ALTIMETRY", label: "MET · Altimetry & Pressure Altitude Calculator" },
  { value: "COMPASS_HEADING", label: "NAV · Compass Heading & Variation/Deviation" },
  { value: "TIME_CONVERSION", label: "NAV · Aviation Time & UTC Conversion" },
  { value: "CHART_SCALE", label: "NAV · Chart Scale & Ground Distance" },
  { value: "WIND_TRIANGLE", label: "NAV · Wind Triangle & Drift Calculator" },
  { value: "HP_ILLUSIONS", label: "HP · Spatial Disorientation & Illusion Simulator" },
  { value: "HP_HYPOXIA", label: "HP · Hypoxia & Time of Useful Consciousness Lab" },
  { value: "FPP_DENSITY_ALT", label: "FPP · Density Altitude & Hover Performance Lab" },
  { value: "FPP_RUNWAY_WIND", label: "FPP · Wind Component & Slope Lab" },
  { value: "ALW_LICENSING", label: "ALW · SACAA Licensing & Recency Checker" },
  { value: "ALW_MEDICAL", label: "ALW · Part 67 Medical Validity Calculator" },
  { value: "POF_AIRFLOW_AOA", label: "POF · Blade Airflow, Induced Flow & AOA Lab" },
  { value: "POF_POWER_CURVE", label: "POF · Total Power Required Curve & Speeds Lab" },
];

function cloneOverview(src: SubjectOverviewContent): SubjectOverviewContent {
  return JSON.parse(JSON.stringify(src));
}

function AdminStudyOverviewsEditorInner() {
  const searchParams = useSearchParams();
  const initialParam = (searchParams.get("subject") || "POF_H").toUpperCase() as MandatorySubjectCode;
  const initialCode: MandatorySubjectCode = RECOMMENDED_STUDY_SEQUENCE.includes(initialParam)
    ? initialParam
    : "POF_H";

  const [selectedCode, setSelectedCode] = useState<MandatorySubjectCode>(initialCode);
  const [draft, setDraft] = useState<SubjectOverviewContent | null>(null);
  const [expandedSectionIdx, setExpandedSectionIdx] = useState<number | null>(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [hasCustomOverride, setHasCustomOverride] = useState(false);
  const [overrideMap, setOverrideMap] = useState<Record<string, boolean>>({});

  const refreshOverrideFlags = useCallback(() => {
    const flags: Record<string, boolean> = {};
    for (const code of RECOMMENDED_STUDY_SEQUENCE) {
      flags[code] = SubjectOverviewStore.hasOverride(code);
    }
    setOverrideMap(flags);
    setHasCustomOverride(Boolean(flags[selectedCode]));
  }, [selectedCode]);

  const loadSubjectDraft = useCallback((code: MandatorySubjectCode) => {
    const meta = getSubjectOverviewMeta(code) || SubjectOverviewStore.getDefaultOverview(code);
    if (meta) {
      setDraft(cloneOverview(meta));
      setExpandedSectionIdx(meta.customSections && meta.customSections.length > 0 ? 0 : null);
    }
    setHasCustomOverride(SubjectOverviewStore.hasOverride(code));
  }, []);

  useEffect(() => {
    let mounted = true;
    SubjectOverviewStore.fetchOverridesFromServer().then(() => {
      if (!mounted) return;
      refreshOverrideFlags();
      loadSubjectDraft(selectedCode);
    });
    return () => {
      mounted = false;
    };
  }, [selectedCode, loadSubjectDraft, refreshOverrideFlags]);

  const handleSelectSubject = (code: MandatorySubjectCode) => {
    setSelectedCode(code);
    setStatusBanner(null);
    loadSubjectDraft(code);
  };

  const handleSave = async () => {
    if (!draft) return;
    setIsSaving(true);
    setStatusBanner(null);
    const res = await SubjectOverviewStore.saveOverview(selectedCode, draft);
    setIsSaving(false);
    refreshOverrideFlags();
    if (res.success) {
      setStatusBanner({
        type: "success",
        text: `Saved ${selectedCode} Study Overview. Changes are live for all students.`,
      });
    } else {
      setStatusBanner({
        type: "error",
        text: res.error || "Failed to save overview.",
      });
    }
  };

  const handleResetToDefault = async () => {
    if (
      !window.confirm(
        `Reset ${selectedCode} back to the built-in default overview? Any custom edits for ${selectedCode} will be removed.`
      )
    ) {
      return;
    }
    setIsResetting(true);
    setStatusBanner(null);
    const res = await SubjectOverviewStore.resetOverview(selectedCode);
    setIsResetting(false);
    refreshOverrideFlags();
    loadSubjectDraft(selectedCode);
    if (res.success) {
      setStatusBanner({
        type: "success",
        text: `${selectedCode} has been reset to its built-in default overview.`,
      });
    } else {
      setStatusBanner({
        type: "error",
        text: res.error || "Failed to reset overview.",
      });
    }
  };

  const updateDraftField = <K extends keyof SubjectOverviewContent>(
    key: K,
    value: SubjectOverviewContent[K]
  ) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const updateSection = (idx: number, updater: (sec: SubjectOverviewSection) => SubjectOverviewSection) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const list = [...(prev.customSections || [])];
      if (!list[idx]) return prev;
      list[idx] = updater(list[idx]);
      return { ...prev, customSections: list };
    });
  };

  const addSection = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      const existing = prev.customSections || [];
      const nextNum = existing.length + 1;
      const newSec: SubjectOverviewSection = {
        id: `${prev.code}_OV_CUSTOM_${Date.now()}`,
        partLabel: "Custom Module",
        sectionCode: `${nextNum}.1`,
        title: `New Section ${nextNum}`,
        summary: "Enter a concise overview summary for this syllabus unit.",
        paragraphs: [""],
        keyPoints: [],
      };
      const next = [...existing, newSec];
      setExpandedSectionIdx(next.length - 1);
      return { ...prev, contentStatus: "READY", customSections: next };
    });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      if (!prev || !prev.customSections) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.customSections.length) return prev;
      const list = [...prev.customSections];
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      setExpandedSectionIdx(target);
      return { ...prev, customSections: list };
    });
  };

  const deleteSection = (idx: number) => {
    if (!window.confirm("Delete this overview section?")) return;
    setDraft((prev) => {
      if (!prev || !prev.customSections) return prev;
      const list = prev.customSections.filter((_, i) => i !== idx);
      setExpandedSectionIdx(null);
      return { ...prev, customSections: list };
    });
  };

  if (!draft) {
    return (
      <div className="p-8 text-sm text-slate-500 dark:text-slate-400">
        Loading Study Overview editor...
      </div>
    );
  }

  const sections = draft.customSections || [];

  return (
    <div className="space-y-6 animate-fadeIn pb-14">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Super Admin Native CMS</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight mt-0.5">
            Study Overviews Editor
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Edit any SACAA PPL(H) Study Overview natively — sections, tables, key terms, callouts,
            interactive calculators, and quick knowledge checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/student/subject/${selectedCode}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-cyan-400 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview as Student</span>
          </Link>

          {hasCustomOverride && (
            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={isResetting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 text-xs font-bold text-amber-800 dark:text-amber-300 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isResetting ? "Resetting..." : "Reset to Default"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm transition-all cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {statusBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusBanner.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Subject Selector Strip (01 → 08) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-3 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {RECOMMENDED_STUDY_SEQUENCE.map((code, idx) => {
            const meta = getSubjectOverviewMeta(code);
            const active = code === selectedCode;
            const isCustomized = Boolean(overrideMap[code]);
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleSelectSubject(code)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-indigo-900 text-cyan-400 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    active
                      ? "bg-cyan-500 text-indigo-950"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{code}</span>
                {isCustomized && (
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-400/40">
                    Edited
                  </span>
                )}
                {meta?.contentStatus === "CONTENT_PENDING" && !isCustomized && (
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500">
                    Pending
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top-Level Subject Overview Metadata */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-500" />
            <span>{selectedCode} Overview Metadata</span>
          </h2>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Sequence #{draft.sequenceNumber} · {sections.length} Sections
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Display Title
            </span>
            <input
              type="text"
              value={draft.displayTitle}
              onChange={(e) => updateDraftField("displayTitle", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Overview Document Subtitle
            </span>
            <input
              type="text"
              value={draft.overviewTitle || ""}
              onChange={(e) => updateDraftField("overviewTitle", e.target.value)}
              placeholder="e.g. Groundwork of Helicopter Aerodynamics..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Phase Label
            </span>
            <input
              type="text"
              value={draft.phaseLabel}
              onChange={(e) => updateDraftField("phaseLabel", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Content Status
            </span>
            <select
              value={draft.contentStatus}
              onChange={(e) =>
                updateDraftField("contentStatus", e.target.value as "READY" | "CONTENT_PENDING")
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="READY">READY (Curated Interactive Overview)</option>
              <option value="CONTENT_PENDING">CONTENT_PENDING (Syllabus Outline Only)</option>
            </select>
          </label>

          <label className="space-y-1 block md:col-span-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Flight Exercise Alignment
            </span>
            <input
              type="text"
              value={draft.flightExerciseAlignment}
              onChange={(e) => updateDraftField("flightExerciseAlignment", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="space-y-1 block md:col-span-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Why This Study Order
            </span>
            <textarea
              rows={2}
              value={draft.whyThisOrder}
              onChange={(e) => updateDraftField("whyThisOrder", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </label>

          <label className="space-y-1 block md:col-span-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lead Summary
            </span>
            <textarea
              rows={3}
              value={draft.leadSummary}
              onChange={(e) => updateDraftField("leadSummary", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </label>
        </div>
      </section>

      {/* Sections Editor */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-500" />
            <span>Interactive Overview Sections ({sections.length})</span>
          </h2>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Section</span>
          </button>
        </div>

        {sections.length === 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No custom interactive sections defined yet for {selectedCode}. Click &quot;Add
              Section&quot; to start authoring this Study Overview natively.
            </p>
          </div>
        )}

        {sections.map((sec, idx) => {
          const isOpen = expandedSectionIdx === idx;
          return (
            <div
              key={sec.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-xs overflow-hidden"
            >
              {/* Section Accordion Header */}
              <div className="px-4 py-3 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/70 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setExpandedSectionIdx(isOpen ? null : idx)}
                  className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400 flex-shrink-0">
                    {sec.sectionCode || `#${idx + 1}`}
                  </span>
                  <div className="min-w-0">
                    {sec.partLabel && (
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                        {sec.partLabel}
                      </div>
                    )}
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {sec.title}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    title="Move Section Up"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-600 hover:bg-slate-200/60 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sections.length - 1}
                    title="Move Section Down"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-600 hover:bg-slate-200/60 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSection(idx)}
                    title="Delete Section"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedSectionIdx(isOpen ? null : idx)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Section Body Editor */}
              {isOpen && (
                <div className="p-5 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Section Code
                      </span>
                      <input
                        type="text"
                        value={sec.sectionCode || ""}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({ ...s, sectionCode: e.target.value }))
                        }
                        placeholder="e.g. 1.1"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="space-y-1 block md:col-span-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Part / Chapter Label
                      </span>
                      <input
                        type="text"
                        value={sec.partLabel || ""}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({ ...s, partLabel: e.target.value }))
                        }
                        placeholder="e.g. 1. Aerodynamic Forces & Blade Airflow Dynamics"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="space-y-1 block md:col-span-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Section Title
                      </span>
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({ ...s, title: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Interactive Calculator Module
                      </span>
                      <select
                        value={sec.interactiveCalculator || ""}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            interactiveCalculator: e.target.value
                              ? (e.target.value as SubjectOverviewSection["interactiveCalculator"])
                              : undefined,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      >
                        {CALCULATOR_OPTIONS.map((opt) => (
                          <option key={opt.value || "none"} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="space-y-1 block">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Summary</span>
                    <textarea
                      rows={2}
                      value={sec.summary}
                      onChange={(e) =>
                        updateSection(idx, (s) => ({ ...s, summary: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                    />
                  </label>

                  {/* Paragraphs */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Paragraphs ({sec.paragraphs?.length || 0})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(idx, (s) => ({
                            ...s,
                            paragraphs: [...(s.paragraphs || []), ""],
                          }))
                        }
                        className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        + Add Paragraph
                      </button>
                    </div>
                    {(sec.paragraphs || []).map((p, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-2">
                        <textarea
                          rows={2}
                          value={p}
                          onChange={(e) =>
                            updateSection(idx, (s) => {
                              const next = [...(s.paragraphs || [])];
                              next[pIdx] = e.target.value;
                              return { ...s, paragraphs: next };
                            })
                          }
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({
                              ...s,
                              paragraphs: (s.paragraphs || []).filter((_, i) => i !== pIdx),
                            }))
                          }
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Remove Paragraph"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Key Points */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Key Points / Bullet Takeaways ({sec.keyPoints?.length || 0})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(idx, (s) => ({
                            ...s,
                            keyPoints: [...(s.keyPoints || []), ""],
                          }))
                        }
                        className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        + Add Key Point
                      </button>
                    </div>
                    {(sec.keyPoints || []).map((kp, kpIdx) => (
                      <div key={kpIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={kp}
                          onChange={(e) =>
                            updateSection(idx, (s) => {
                              const next = [...(s.keyPoints || [])];
                              next[kpIdx] = e.target.value;
                              return { ...s, keyPoints: next };
                            })
                          }
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({
                              ...s,
                              keyPoints: (s.keyPoints || []).filter((_, i) => i !== kpIdx),
                            }))
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Interactive Key Terms */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Interactive Key Terms ({sec.keyTerms?.length || 0})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(idx, (s) => ({
                            ...s,
                            keyTerms: [...(s.keyTerms || []), { term: "", definition: "" }],
                          }))
                        }
                        className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                      >
                        + Add Key Term
                      </button>
                    </div>
                    {(sec.keyTerms || []).map((kt, ktIdx) => (
                      <div
                        key={ktIdx}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-start p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
                      >
                        <input
                          type="text"
                          placeholder="Term"
                          value={kt.term}
                          onChange={(e) =>
                            updateSection(idx, (s) => {
                              const next = [...(s.keyTerms || [])];
                              next[ktIdx] = { ...next[ktIdx], term: e.target.value };
                              return { ...s, keyTerms: next };
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <div className="sm:col-span-2 flex items-start gap-2">
                          <textarea
                            rows={2}
                            placeholder="Definition"
                            value={kt.definition}
                            onChange={(e) =>
                              updateSection(idx, (s) => {
                                const next = [...(s.keyTerms || [])];
                                next[ktIdx] = { ...next[ktIdx], definition: e.target.value };
                                return { ...s, keyTerms: next };
                              })
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSection(idx, (s) => ({
                                ...s,
                                keyTerms: (s.keyTerms || []).filter((_, i) => i !== ktIdx),
                              }))
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Callout Box */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Operational Callout / Tip Box
                      </span>
                      {sec.callout ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({ ...s, callout: undefined }))
                          }
                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                        >
                          Remove Callout
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({
                              ...s,
                              callout: {
                                type: "flight-link",
                                title: "Operational Flight Example",
                                body: "",
                              },
                            }))
                          }
                          className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          + Add Callout
                        </button>
                      )}
                    </div>
                    {sec.callout && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={sec.callout.type}
                          onChange={(e) =>
                            updateSection(idx, (s) => ({
                              ...s,
                              callout: s.callout
                                ? {
                                    ...s.callout,
                                    type: e.target.value as
                                      | "flight-link"
                                      | "exam-tip"
                                      | "caution"
                                      | "sacaa-note",
                                  }
                                : undefined,
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                        >
                          <option value="flight-link">Flight Link</option>
                          <option value="exam-tip">Exam Tip</option>
                          <option value="caution">Caution / Safety</option>
                          <option value="sacaa-note">SACAA Note</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Callout Title"
                          value={sec.callout.title}
                          onChange={(e) =>
                            updateSection(idx, (s) => ({
                              ...s,
                              callout: s.callout
                                ? { ...s.callout, title: e.target.value }
                                : undefined,
                            }))
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <textarea
                          rows={2}
                          placeholder="Callout Body"
                          value={sec.callout.body}
                          onChange={(e) =>
                            updateSection(idx, (s) => ({
                              ...s,
                              callout: s.callout
                                ? { ...s.callout, body: e.target.value }
                                : undefined,
                            }))
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Table Editor */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                        <Table2 className="w-3.5 h-3.5 text-cyan-500" />
                        <span>Reference Table</span>
                      </span>
                      {sec.table ? (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              updateSection(idx, (s) => {
                                if (!s.table) return s;
                                const cols = Math.max(1, s.table.headers.length);
                                return {
                                  ...s,
                                  table: {
                                    ...s.table,
                                    rows: [...s.table.rows, Array(cols).fill("")],
                                  },
                                };
                              })
                            }
                            className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            + Add Row
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSection(idx, (s) => ({ ...s, table: undefined }))
                            }
                            className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                          >
                            Remove Table
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({
                              ...s,
                              table: {
                                caption: "Reference Table",
                                headers: ["Component", "Definition", "Effect"],
                                rows: [["", "", ""]],
                              },
                            }))
                          }
                          className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          + Add Table
                        </button>
                      )}
                    </div>

                    {sec.table && (
                      <div className="space-y-2 overflow-x-auto">
                        <input
                          type="text"
                          placeholder="Table Caption"
                          value={sec.table.caption || ""}
                          onChange={(e) =>
                            updateSection(idx, (s) => ({
                              ...s,
                              table: s.table ? { ...s.table, caption: e.target.value } : undefined,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <div className="space-y-1.5">
                          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${sec.table.headers.length}, minmax(120px, 1fr)) 32px` }}>
                            {sec.table.headers.map((h, hIdx) => (
                              <input
                                key={hIdx}
                                type="text"
                                value={h}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    if (!s.table) return s;
                                    const headers = [...s.table.headers];
                                    headers[hIdx] = e.target.value;
                                    return { ...s, table: { ...s.table, headers } };
                                  })
                                }
                                className="px-2 py-1 rounded bg-indigo-900 text-cyan-300 font-bold text-[11px]"
                              />
                            ))}
                            <div />
                          </div>
                          {sec.table.rows.map((row, rIdx) => (
                            <div
                              key={rIdx}
                              className="grid gap-1.5 items-center"
                              style={{
                                gridTemplateColumns: `repeat(${sec.table!.headers.length}, minmax(120px, 1fr)) 32px`,
                              }}
                            >
                              {sec.table!.headers.map((_, cIdx) => (
                                <input
                                  key={cIdx}
                                  type="text"
                                  value={row[cIdx] || ""}
                                  onChange={(e) =>
                                    updateSection(idx, (s) => {
                                      if (!s.table) return s;
                                      const rows = s.table.rows.map((r) => [...r]);
                                      rows[rIdx][cIdx] = e.target.value;
                                      return { ...s, table: { ...s.table, rows } };
                                    })
                                  }
                                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] text-slate-900 dark:text-white"
                                />
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection(idx, (s) => {
                                    if (!s.table) return s;
                                    return {
                                      ...s,
                                      table: {
                                        ...s.table,
                                        rows: s.table.rows.filter((_, i) => i !== rIdx),
                                      },
                                    };
                                  })
                                }
                                className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Knowledge Check Editor */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5 text-cyan-500" />
                        <span>Quick Knowledge Check (Self-Check · Does Not Affect Overall Scores)</span>
                      </span>
                      {sec.quickCheck ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({ ...s, quickCheck: undefined }))
                          }
                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                        >
                          Remove Quick Check
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(idx, (s) => ({
                              ...s,
                              quickCheck: {
                                question: "",
                                options: ["", "", "", ""],
                                correctIndex: 0,
                                explanation: "",
                              },
                            }))
                          }
                          className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          + Add Quick Check
                        </button>
                      )}
                    </div>

                    {sec.quickCheck && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Question prompt"
                          value={sec.quickCheck.question}
                          onChange={(e) =>
                            updateSection(idx, (s) => ({
                              ...s,
                              quickCheck: s.quickCheck
                                ? { ...s.quickCheck, question: e.target.value }
                                : undefined,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <div className="space-y-1.5">
                          {sec.quickCheck.options.map((opt, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`qc-correct-${sec.id}`}
                                checked={sec.quickCheck!.correctIndex === oIdx}
                                onChange={() =>
                                  updateSection(idx, (s) => ({
                                    ...s,
                                    quickCheck: s.quickCheck
                                      ? { ...s.quickCheck, correctIndex: oIdx }
                                      : undefined,
                                  }))
                                }
                                title="Mark as correct option"
                              />
                              <input
                                type="text"
                                placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                value={opt}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    if (!s.quickCheck) return s;
                                    const options = [...s.quickCheck.options];
                                    options[oIdx] = e.target.value;
                                    return {
                                      ...s,
                                      quickCheck: { ...s.quickCheck, options },
                                    };
                                  })
                                }
                                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                              />
                            </div>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Explanation shown after answering"
                          value={sec.quickCheck.explanation}
                          onChange={(e) =>
                            updateSection(idx, (s) => ({
                              ...s,
                              quickCheck: s.quickCheck
                                ? { ...s.quickCheck, explanation: e.target.value }
                                : undefined,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default function AdminStudyOverviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500 dark:text-slate-400">
          Loading Study Overviews Editor...
        </div>
      }
    >
      <AdminStudyOverviewsEditorInner />
    </Suspense>
  );
}
