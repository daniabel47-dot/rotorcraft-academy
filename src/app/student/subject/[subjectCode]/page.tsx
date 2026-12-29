"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import {
  RECOMMENDED_STUDY_SEQUENCE,
  SubjectOverviewProgress,
  SubjectOverviewSection,
  SubjectOverviewStore,
  getRecommendedSubjects,
  getSequenceNumber,
  getSubjectOverviewMeta,
} from "@/lib/data/subjectOverviews";
import { ProfileManager } from "@/lib/profileManager";
import {
  FloatingQuickNoteButton,
  SubjectNotesCard,
  SubjectNotesDrawer,
  useSubjectNotesCount,
} from "@/components/student/SubjectNotesPanel";
import { TelemetryManager } from "@/lib/telemetry";
import { UserManager } from "@/lib/userManager";
import { formatExamDate, getSubjectScheduleInfo } from "@/lib/studyReminders";
import { AltimetryCalculator, IsaTempCalculator } from "@/components/student/InteractiveMetCalculators";
import {
  AviationTimeCalculator,
  ChartScaleCalculator,
  CompassHeadingCalculator,
  WindTriangleCalculator,
} from "@/components/student/InteractiveNavCalculators";
import { HypoxiaPhysiologyLab, IllusionSimulator } from "@/components/student/InteractiveHpTools";
import {
  CircuitDensityAltitudeLab,
  RunwaySlopeAndWindLab,
} from "@/components/student/InteractiveFppCalculators";
import {
  LicensingAndRecencyChecker,
  MedicalValidityCalculator,
} from "@/components/student/InteractiveAlwTools";
import { PofAirflowAoaLab, PofPowerCurveLab } from "@/components/student/InteractivePofTools";
import { getStudySite } from "@/lib/data/studySites";
import {
  InteractiveBriefingSite,
  type StudySiteProgressPayload,
} from "@/components/student/InteractiveBriefingSite";
import { SubjectCode, UserProfile } from "@/types";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  BookOpenCheck,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  FileText,
  HelpCircle,
  Info,
  Layers,
  Lightbulb,
  NotebookPen,
  Pencil,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";

export default function SubjectOverviewPage() {
  const params = useParams();
  const rawCode = (params?.subjectCode as string)?.toUpperCase() as SubjectCode;
  const [subjectVersion, setSubjectVersion] = useState(0);

  useEffect(() => {
    const onSubjectsUpdated = () => setSubjectVersion((v) => v + 1);
    SubjectOverviewStore.fetchOverridesFromServer();
    window.addEventListener("rotorcraft_subjects_updated", onSubjectsUpdated);
    window.addEventListener("rotorcraft_overviews_updated", onSubjectsUpdated);
    return () => {
      window.removeEventListener("rotorcraft_subjects_updated", onSubjectsUpdated);
      window.removeEventListener("rotorcraft_overviews_updated", onSubjectsUpdated);
    };
  }, []);

  const orderedSubjects = useMemo(() => {
    void subjectVersion;
    return getRecommendedSubjects(SUBJECTS);
  }, [subjectVersion]);
  const currentSubject =
    orderedSubjects.find((s) => s.code === rawCode) || orderedSubjects[0];
  const overviewMeta = useMemo(() => {
    void subjectVersion;
    return getSubjectOverviewMeta(currentSubject.code);
  }, [currentSubject.code, subjectVersion]);
  const seqNum = overviewMeta?.sequenceNumber ?? getSequenceNumber(currentSubject.code) ?? 1;
  const displayTitle = overviewMeta?.displayTitle || currentSubject.name;

  // Previous / Next subjects in the recommended 1 → 8 sequence
  const currentSeqIdx = orderedSubjects.findIndex((s) => s.code === currentSubject.code);
  const prevSubject = currentSeqIdx > 0 ? orderedSubjects[currentSeqIdx - 1] : null;
  const nextSubject =
    currentSeqIdx >= 0 && currentSeqIdx < orderedSubjects.length - 1
      ? orderedSubjects[currentSeqIdx + 1]
      : null;

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());
  const [dateSavedToast, setDateSavedToast] = useState(false);

  // Build unified interactive sections: uses rich customSections once text docs are provided,
  // and cleanly falls back to the official SACAA syllabus chapters in the meantime.
  const sections: SubjectOverviewSection[] = useMemo(() => {
    if (overviewMeta?.customSections && overviewMeta.customSections.length > 0) {
      return overviewMeta.customSections;
    }
    return currentSubject.subTopics.map((sub, idx) => ({
      id: sub.id,
      title: sub.name,
      subtitle: `Unit ${idx + 1} of ${currentSubject.subTopics.length}`,
      summary: sub.description,
    }));
  }, [overviewMeta, currentSubject.subTopics]);

  const [reviewedIds, setReviewedIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(sections[0] ? [sections[0].id] : []));
  const [searchQuery, setSearchQuery] = useState("");
  const [showUnreviewedOnly, setShowUnreviewedOnly] = useState(false);

  // Semi-interactive widgets state: revealed key terms, quick-check selections, cockpit scenario drills & 4-stroke cycle stepper
  const [revealedTerms, setRevealedTerms] = useState<Record<string, boolean>>({});
  const [quickCheckSelections, setQuickCheckSelections] = useState<Record<string, number>>({});
  const [activeScenarioIds, setActiveScenarioIds] = useState<Record<string, string>>({});
  const [activeCycleStep, setActiveCycleStep] = useState<Record<string, number>>({});
  const [showAllCycleSteps, setShowAllCycleSteps] = useState<Record<string, boolean>>({});
  const [showOfficialChapters, setShowOfficialChapters] = useState(false);

  // Interactive Field Briefing Site (Gemini Notebook Site) if configured for this subject
  const studySite = useMemo(() => getStudySite(currentSubject.code), [currentSubject.code]);
  const [overviewMode, setOverviewMode] = useState<"site" | "classic">(
    studySite ? "site" : "classic"
  );
  const [siteProgress, setSiteProgress] = useState<StudySiteProgressPayload | null>(null);

  // Quick Study Notes drawer state + live count for this subject
  const [isNotesDrawerOpen, setIsNotesDrawerOpen] = useState(false);
  const subjectNotesCount = useSubjectNotesCount(profile?.id, currentSubject.code);

  useEffect(() => {
    setOverviewMode(studySite ? "site" : "classic");
    setSiteProgress(null);
  }, [studySite, currentSubject.code]);

  useEffect(() => {
    const sync = () => {
      const p = ProfileManager.getProfile();
      setProfile(p);
      setReviewedIds(SubjectOverviewProgress.getReviewedIds(p?.id, currentSubject.code));
    };

    sync();
    // Auto-expand the first section (or first two for curated briefings) so content is immediately engaging
    const initialExpanded =
      overviewMeta?.contentStatus === "READY"
        ? sections.slice(0, 2).map((s) => s.id)
        : sections.slice(0, 1).map((s) => s.id);
    setExpandedIds(new Set(initialExpanded));
    setSearchQuery("");
    setShowUnreviewedOnly(false);
    setRevealedTerms({});
    setQuickCheckSelections({});
    setActiveScenarioIds({});
    setActiveCycleStep({});
    setShowAllCycleSteps({});
    setShowOfficialChapters(false);

    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_overview_progress_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_overview_progress_updated", sync);
    };
  }, [currentSubject.code, sections, overviewMeta?.contentStatus]);

  // Track active Study Overview & interactive module time into Study Time ONLY (never affects overall/exam scores)
  useEffect(() => {
    if (currentSubject.isComingSoon) return;
    const uid = profile?.id;
    if (!uid) return;

    let lastTickMs = Date.now();
    let pendingSeconds = 0;

    const flush = () => {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        const deltaSec = Math.floor((now - lastTickMs) / 1000);
        if (deltaSec > 0 && deltaSec <= 120) {
          pendingSeconds += deltaSec;
        }
      }
      lastTickMs = now;
      if (pendingSeconds >= 5) {
        TelemetryManager.recordOverviewStudyTime(currentSubject.code, pendingSeconds, uid);
        pendingSeconds = 0;
      }
    };

    const interval = setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        const deltaSec = Math.floor((now - lastTickMs) / 1000);
        if (deltaSec > 0 && deltaSec <= 120) {
          pendingSeconds += deltaSec;
        }
      }
      lastTickMs = now;
      if (pendingSeconds >= 30) {
        TelemetryManager.recordOverviewStudyTime(currentSubject.code, pendingSeconds, uid);
        pendingSeconds = 0;
      }
    }, 10000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush();
      } else {
        lastTickMs = Date.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", flush);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", flush);
      flush();
    };
  }, [currentSubject.code, currentSubject.isComingSoon, profile?.id]);

  const reviewedSet = useMemo(() => new Set(reviewedIds), [reviewedIds]);
  const reviewedCount = sections.filter((sec) => reviewedSet.has(sec.id)).length;
  const progressPct =
    sections.length > 0 ? Math.round((reviewedCount / sections.length) * 100) : 0;

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sections.filter((sec) => {
      if (showUnreviewedOnly && reviewedSet.has(sec.id)) return false;
      if (!q) return true;
      const hay = [
        sec.partLabel || "",
        sec.sectionCode || "",
        sec.title,
        sec.subtitle || "",
        sec.summary,
        ...(sec.paragraphs || []),
        ...(sec.keyPoints || []),
        ...(sec.formulas || []).flatMap((f) => [f.label, f.expression, f.note || ""]),
        ...(sec.workedExamples || []).flatMap((ex) => [
          ex.title,
          ex.problem,
          ex.result,
          ...ex.steps.flatMap((s) => [s.label, s.calculation]),
        ]),
        ...(sec.subItems || []).flatMap((item) => [
          item.title,
          item.description || "",
          ...(item.details || []).flatMap((d) => [d.label, d.value]),
        ]),
        ...(sec.table ? [...sec.table.headers, ...sec.table.rows.flat()] : []),
        ...(sec.cycleSteps || []).flatMap((st) => [
          st.title,
          st.pistonTravel,
          st.intakeValve,
          st.exhaustValve,
          st.event,
          ...(st.extraNotes || []),
        ]),
        ...(sec.scenarioDrill
          ? sec.scenarioDrill.scenarios.flatMap((sc) => [sc.label, sc.actionTitle, sc.actionDetail])
          : []),
        ...(sec.keyTerms || []).flatMap((kt) => [kt.term, kt.definition]),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sections, searchQuery, showUnreviewedOnly, reviewedSet]);

  const toggleSectionExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(sections.map((s) => s.id)));
  const collapseAll = () => setExpandedIds(new Set());

  const handleToggleReviewed = (id: string) => {
    const next = SubjectOverviewProgress.toggleReviewedId(profile?.id, currentSubject.code, id);
    setReviewedIds(next);
  };

  const handleJumpToSection = (id: string) => {
    setExpandedIds((prev) => new Set(prev).add(id));
    setSearchQuery("");
    setShowUnreviewedOnly(false);
    setTimeout(() => {
      const el = document.getElementById(`overview-section-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 50);
  };

  const subjectExamDate = profile.subjectExamDates?.[currentSubject.code] || "";
  const scheduleInfo = getSubjectScheduleInfo(currentSubject.code, subjectExamDate || undefined);

  const handleExamDateChange = (newDate: string) => {
    const updatedDates: Partial<Record<SubjectCode, string>> = {
      ...(profile.subjectExamDates || {}),
    };
    if (newDate.trim()) {
      updatedDates[currentSubject.code] = newDate.trim();
    } else {
      delete updatedDates[currentSubject.code];
    }
    const saved = ProfileManager.saveProfile({ subjectExamDates: updatedDates });
    setProfile(saved);
    setDateSavedToast(true);
    setTimeout(() => setDateSavedToast(false), 2200);
  };

  const allExpanded = sections.length > 0 && expandedIds.size >= sections.length;

  if (currentSubject.isComingSoon) {
    const activeSubjects = orderedSubjects.filter((s) => !s.isComingSoon);
    return (
      <div className="max-w-3xl mx-auto py-8 space-y-6 animate-fadeIn pb-12">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/student/dashboard" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">
            Study Overview
          </Link>
          <span>/</span>
          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
            {currentSubject.code} • Coming Soon
          </span>
        </div>

        <div className="bg-canvas-pure dark:bg-slate-900 rounded-2xl border border-amber-300/80 dark:border-amber-800/70 shadow-card p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-indigo-900 text-cyan-400">
              {currentSubject.code}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 uppercase">
              <Clock className="w-3.5 h-3.5" />
              Coming Soon
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
              {displayTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Approved SACAA PPL(H) study resources, interactive chapter overviews, practice questions, timed mock exams, and RAG Ground Tutor indexing for{" "}
              <strong>{displayTitle}</strong> are coming soon.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Explore Available SACAA Subjects Now
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {activeSubjects.map((subj) => (
                <Link
                  key={subj.code}
                  href={`/student/subject/${subj.code}`}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-cyan-500 transition-all flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold text-cyan-700 dark:text-cyan-400 block">
                      {subj.code}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white truncate block">
                      {subj.shortName}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Study Overview</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Breadcrumb & Back Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/student/dashboard"
            className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors font-medium"
          >
            Study Overview
          </Link>
          <span>/</span>
          <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400">
            Step {String(seqNum).padStart(2, "0")} · {displayTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsNotesDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-400/60 bg-cyan-50 dark:bg-cyan-950/50 text-xs font-bold text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 transition-all shadow-2xs cursor-pointer"
          >
            <NotebookPen className="w-3.5 h-3.5" />
            <span>Add Note</span>
            {subjectNotesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-cyan-600 text-white font-mono text-[10px] font-bold">
                {subjectNotesCount}
              </span>
            )}
          </button>
          {(profile?.role === "ADMIN" || UserManager.getCurrentUser()?.role === "ADMIN") && (
            <Link
              href={`/admin/overviews?subject=${currentSubject.code}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/50 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-all shadow-2xs"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Overview (Admin)</span>
            </Link>
          )}
          <Link
            href="/student/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-cyan-600 hover:border-cyan-400 transition-all shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Study Overview</span>
          </Link>
        </div>
      </div>

      {/* Compact 1 → 8 Sequence Switcher Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-canvas-border dark:border-slate-800 p-2 shadow-2xs overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {RECOMMENDED_STUDY_SEQUENCE.map((code, idx) => {
            const meta = getSubjectOverviewMeta(code);
            const subjObj = SUBJECTS.find((s) => s.code === code);
            const isCurrent = code === currentSubject.code;
            const isComingSoon = Boolean(subjObj?.isComingSoon);
            if (isComingSoon) {
              return (
                <span
                  key={code}
                  title={`${meta?.displayTitle || code} — Coming Soon`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 cursor-not-allowed"
                >
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-500">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{meta?.displayTitle || code}</span>
                  <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    Coming Soon
                  </span>
                </span>
              );
            }
            return (
              <Link
                key={code}
                href={`/student/subject/${code}`}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap ${
                  isCurrent
                    ? "bg-indigo-900 text-cyan-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    isCurrent
                      ? "bg-cyan-500 text-indigo-950"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{meta?.displayTitle || code}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Hero Subject Overview Banner */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 sm:p-8 shadow-card">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6">
          {/* Left: Subject Identity, Phase & Lead Summary */}
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-indigo-900 text-cyan-400">
                STEP {String(seqNum).padStart(2, "0")} OF 08
              </span>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {currentSubject.code}
              </span>
              {overviewMeta && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300">
                  {overviewMeta.phaseLabel}
                </span>
              )}
              <span
                title="Active time in Study Overviews & interactive modules counts toward your Study Time, while Quick Checks and interactive tools never affect your overall or exam readiness scores."
                className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
              >
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Counts Toward Study Time · Zero Impact on Overall Scores</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 dark:text-white tracking-tight">
              {displayTitle}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {overviewMeta?.leadSummary || currentSubject.description}
            </p>

            {/* SACAA Exam Blueprint Metadata */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <FileText className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                {currentSubject.sacaaQuestionCount} SACAA Questions
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                {currentSubject.timeLimitMinutes} Min Exam Limit
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                75% Pass Mark
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                {sections.length} Syllabus Units
              </span>
            </div>
          </div>

          {/* Right: Target SACAA Exam Date & Interactive Overview Progress */}
          <div className="w-full xl:w-80 flex-shrink-0 space-y-3">
            {/* Target Exam Date Widget */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono font-bold uppercase text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Target SACAA Exam Date</span>
                </span>
                {dateSavedToast ? (
                  <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    Saved
                  </span>
                ) : scheduleInfo.isScheduled ? (
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                      scheduleInfo.urgency === "URGENT" || scheduleInfo.urgency === "OVERDUE"
                        ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"
                        : scheduleInfo.urgency === "HIGH"
                        ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                        : "bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300"
                    }`}
                  >
                    {scheduleInfo.isToday
                      ? "Today"
                      : scheduleInfo.isPastDue
                      ? `${Math.abs(scheduleInfo.daysRemaining || 0)}d past`
                      : `${scheduleInfo.daysRemaining}d left`}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="subject-overview-exam-date"
                  type="date"
                  value={subjectExamDate}
                  onChange={(e) => handleExamDateChange(e.target.value)}
                  aria-label={`Target SACAA exam date for ${displayTitle}`}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                />
                {subjectExamDate && (
                  <button
                    type="button"
                    onClick={() => handleExamDateChange("")}
                    title="Clear target exam date"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {scheduleInfo.isReminderActive ? (
                <div className="text-[11px] text-cyan-700 dark:text-cyan-300 font-semibold flex items-center gap-1.5">
                  <Bell className="w-3 h-3 flex-shrink-0" />
                  <span>Daily study reminder active ({formatExamDate(subjectExamDate)})</span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Daily study reminders activate automatically 14 days prior.
                </p>
              )}
            </div>

            {/* Interactive Reading Checklist Progress */}
            {(() => {
              const useSiteMetrics = Boolean(studySite && overviewMode === "site");
              const activeDone = useSiteMetrics
                ? siteProgress?.checkedCount ?? 0
                : reviewedCount;
              const activeTotal = useSiteMetrics
                ? siteProgress?.totalTopics ?? studySite?.topicCount ?? 0
                : sections.length;
              const activePct =
                activeTotal > 0 ? Math.round((activeDone / activeTotal) * 100) : 0;

              return (
                <div className="p-4 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">
                      {useSiteMetrics ? "Briefing Mastery" : "Overview Progress"}
                    </span>
                    <span className="font-mono font-bold text-cyan-400">
                      {activeDone} / {activeTotal} ({activePct}%)
                    </span>
                  </div>
                  <div className="w-full bg-indigo-950 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        activePct === 100 ? "bg-emerald-400" : "bg-cyan-400"
                      }`}
                      style={{ width: `${activePct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {useSiteMetrics
                      ? "Check off topics in the Topic Mastery Checklist inside the interactive briefing below."
                      : "Check off each syllabus unit below as you review the overview material."}
                  </p>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* Interactive Field Briefing vs Classic Syllabus Mode Switcher */}
      {studySite && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 px-4 py-3 shadow-xs">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setOverviewMode("site")}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                overviewMode === "site"
                  ? "bg-indigo-950 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Interactive Field Briefing</span>
            </button>
            <button
              type="button"
              onClick={() => setOverviewMode("classic")}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                overviewMode === "classic"
                  ? "bg-indigo-950 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Classic SACAA Syllabus &amp; Tools</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsNotesDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-cyan-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <NotebookPen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Study Notes{subjectNotesCount > 0 ? ` (${subjectNotesCount})` : ""}</span>
            </button>
            <Link
              href={`/student/practice?subject=${currentSubject.code}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-bold transition-colors"
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>Practice {displayTitle}</span>
            </Link>
          </div>
        </div>
      )}

      {studySite && overviewMode === "site" ? (
        <div className="space-y-6">
          <InteractiveBriefingSite
            site={studySite}
            userId={profile?.id}
            onProgressChange={setSiteProgress}
          />

          {/* Compact Ready to Apply Action Strip */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-950 dark:text-white">
                Ready to Apply {displayTitle}?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Put your briefing knowledge to the test with SACAA exam questions, a timed mock, or the RAG Ground Tutor.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/student/practice?subject=${currentSubject.code}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-xs"
              >
                <BookOpenCheck className="w-4 h-4" />
                <span>Practice {displayTitle}</span>
              </Link>
              <Link
                href={`/student/mock-exam?subject=${currentSubject.code}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors"
              >
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Take SACAA Timed Mock</span>
              </Link>
              <Link
                href="/student/ai-tutor"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-400 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors"
              >
                <Bot className="w-4 h-4 text-emerald-600" />
                <span>Ask RAG Ground Tutor</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
      /* Main Two-Column Reading & Interactive Study Workspace */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Content (8 cols): Subject Briefing & Interactive Syllabus Sections */}
        <div className="lg:col-span-8 space-y-6">
          {/* Official Subject Briefing Document Container */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-400 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-indigo-950 dark:text-white tracking-tight">
                    {overviewMeta?.overviewTitle || "Subject Briefing & Study Guide"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Why {displayTitle} sits at Step {String(seqNum).padStart(2, "0")} in your SACAA PPL(H) study path
                  </p>
                </div>
              </div>

              {overviewMeta?.contentStatus === "READY" ? (
                <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex-shrink-0">
                  CURATED STUDY BRIEFING
                </span>
              ) : (
                <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 flex-shrink-0">
                  BRIEFING READY FOR TEXT
                </span>
              )}
            </div>

            {overviewMeta?.whyThisOrder && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {overviewMeta.whyThisOrder}
              </div>
            )}

            {overviewMeta?.contentStatus === "CONTENT_PENDING" && (
              <div className="p-4 rounded-xl bg-cyan-50/60 dark:bg-cyan-950/25 border border-dashed border-cyan-300 dark:border-cyan-800 flex items-start gap-3">
                <Info className="w-4 h-4 text-cyan-700 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Detailed Subject Overview Document Coming Soon:
                  </span>{" "}
                  Your instructor&apos;s full curated study briefing for <strong>{displayTitle}</strong> will appear right here — complete with expandable study sections, flight-exercise callouts, key terms, and quick self-checks. In the meantime, use the interactive syllabus checklist below to explore every SACAA unit covered in this subject.
                </div>
              </div>
            )}
          </div>

          {/* Interactive Syllabus Units / Sections Explorer */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 sm:p-6 shadow-card space-y-5">
            {/* Toolbar: Title, Search, Filter & Expand Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-canvas-border dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-black text-indigo-950 dark:text-white tracking-tight">
                  {overviewMeta?.contentStatus === "READY"
                    ? `Interactive Briefing Sections (${sections.length})`
                    : `Interactive Syllabus Units (${sections.length})`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Expand any section to study concepts, try interactive cockpit drills, and check it off once reviewed.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowUnreviewedOnly((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    showUnreviewedOnly
                      ? "bg-cyan-500 text-indigo-950 border-cyan-500"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-400"
                  }`}
                >
                  {showUnreviewedOnly ? "Showing Unreviewed" : "Unreviewed Only"}
                </button>

                <button
                  type="button"
                  onClick={allExpanded ? collapseAll : expandAll}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-cyan-400 transition-colors cursor-pointer"
                >
                  {allExpanded ? "Collapse All" : "Expand All"}
                </button>
              </div>
            </div>

            {/* Search Filter Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="subject-overview-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter ${displayTitle} topics, chapters, tables, or keywords...`}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Accordion Section Cards */}
            {filteredSections.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {showUnreviewedOnly && !searchQuery
                    ? "All sections in this overview are marked reviewed!"
                    : "No sections match your current filter."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setShowUnreviewedOnly(false);
                  }}
                  className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSections.map((sec, listIdx) => {
                  const isExpanded = expandedIds.has(sec.id);
                  const isReviewed = reviewedSet.has(sec.id);
                  const originalIdx = sections.findIndex((x) => x.id === sec.id);
                  const prevPartLabel = listIdx > 0 ? filteredSections[listIdx - 1].partLabel : undefined;
                  const showPartHeader = Boolean(sec.partLabel && sec.partLabel !== prevPartLabel);

                  return (
                    <React.Fragment key={sec.id}>
                      {showPartHeader && (
                        <div className="pt-3 first:pt-0 pb-1 flex items-center gap-2.5">
                          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                          <span className="font-mono text-[11px] font-black uppercase tracking-wider text-indigo-950 dark:text-cyan-400 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700">
                            {sec.partLabel}
                          </span>
                          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                        </div>
                      )}

                      <article
                        id={`overview-section-${sec.id}`}
                        className={`rounded-xl border transition-all overflow-hidden ${
                          isReviewed
                            ? "border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/25 dark:bg-emerald-950/15"
                            : isExpanded
                            ? "border-cyan-400/70 dark:border-cyan-700 bg-white dark:bg-slate-900 shadow-xs"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        {/* Section Header Row */}
                        <div className="p-4 flex items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            {/* Interactive Reviewed Toggle Checkbox */}
                            <button
                              type="button"
                              onClick={() => handleToggleReviewed(sec.id)}
                              aria-label={isReviewed ? `Mark ${sec.title} as unreviewed` : `Mark ${sec.title} as reviewed`}
                              title={isReviewed ? "Reviewed (click to uncheck)" : "Mark section as reviewed"}
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer ${
                                isReviewed
                                  ? "bg-emerald-500 border-emerald-500 text-white"
                                  : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-cyan-500"
                              }`}
                            >
                              {isReviewed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleSectionExpand(sec.id)}
                              className="text-left min-w-0 flex-1 cursor-pointer group"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-900/10 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-400">
                                  {sec.sectionCode || String(originalIdx + 1).padStart(2, "0")}
                                </span>
                                <h3
                                  className={`text-xs sm:text-sm font-bold transition-colors ${
                                    isReviewed
                                      ? "text-emerald-900 dark:text-emerald-300"
                                      : "text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-400"
                                  }`}
                                >
                                  {sec.title}
                                </h3>
                                {isReviewed && (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                    Reviewed
                                  </span>
                                )}
                              </div>
                              {!isExpanded && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                                  {sec.summary}
                                </p>
                              )}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleSectionExpand(sec.id)}
                            aria-label={isExpanded ? "Collapse section" : "Expand section"}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer flex-shrink-0"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        {/* Expanded Content Body */}
                        {isExpanded && (
                          <div className="px-4 sm:px-5 pb-5 pt-2 sm:pl-12 space-y-5 border-t border-slate-100 dark:border-slate-800/80 animate-fadeIn">
                            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed pt-1 font-medium">
                              {sec.summary}
                            </p>

                            {/* Rich Prose Paragraphs */}
                            {sec.paragraphs && sec.paragraphs.length > 0 && (
                              <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                {sec.paragraphs.map((para, pIdx) => (
                                  <p key={pIdx}>{para}</p>
                                ))}
                              </div>
                            )}

                            {/* Key Bullet Takeaways */}
                            {sec.keyPoints && sec.keyPoints.length > 0 && (
                              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Key Points &amp; Rules
                                </h4>
                                <ul className="space-y-1.5">
                                  {sec.keyPoints.map((pt, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-1.5 flex-shrink-0" />
                                      <span>{pt}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Aviation Formula Cards */}
                            {sec.formulas && sec.formulas.length > 0 && (
                              <div className="space-y-2">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Key Flight-Planning Formulas
                                </h4>
                                <div className="space-y-2">
                                  {sec.formulas.map((fm, fIdx) => (
                                    <div
                                      key={fIdx}
                                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-cyan-200/80 dark:border-cyan-900/70 space-y-1"
                                    >
                                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
                                        {fm.label}
                                      </div>
                                      <div className="font-mono text-xs sm:text-sm font-black text-indigo-950 dark:text-white">
                                        {fm.expression}
                                      </div>
                                      {fm.note && (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                          {fm.note}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Live Interactive Aviation Calculators */}
                            {sec.interactiveCalculator === "ISA_TEMP" && <IsaTempCalculator />}
                            {sec.interactiveCalculator === "ALTIMETRY" && <AltimetryCalculator />}
                            {sec.interactiveCalculator === "COMPASS_HEADING" && <CompassHeadingCalculator />}
                            {sec.interactiveCalculator === "TIME_CONVERSION" && <AviationTimeCalculator />}
                            {sec.interactiveCalculator === "CHART_SCALE" && <ChartScaleCalculator />}
                            {sec.interactiveCalculator === "WIND_TRIANGLE" && <WindTriangleCalculator />}
                            {sec.interactiveCalculator === "HP_ILLUSIONS" && <IllusionSimulator />}
                            {sec.interactiveCalculator === "HP_HYPOXIA" && <HypoxiaPhysiologyLab />}
                            {sec.interactiveCalculator === "FPP_DENSITY_ALT" && <CircuitDensityAltitudeLab />}
                            {sec.interactiveCalculator === "FPP_RUNWAY_WIND" && <RunwaySlopeAndWindLab />}
                            {sec.interactiveCalculator === "ALW_LICENSING" && <LicensingAndRecencyChecker />}
                            {sec.interactiveCalculator === "ALW_MEDICAL" && <MedicalValidityCalculator />}
                            {sec.interactiveCalculator === "POF_AIRFLOW_AOA" && <PofAirflowAoaLab />}
                            {sec.interactiveCalculator === "POF_POWER_CURVE" && <PofPowerCurveLab />}

                            {/* Step-by-Step Worked Examples */}
                            {sec.workedExamples && sec.workedExamples.length > 0 && (
                              <div className="space-y-3">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Worked Calculation Examples
                                </h4>
                                <div className="grid gap-3">
                                  {sec.workedExamples.map((ex, eIdx) => (
                                    <div
                                      key={eIdx}
                                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5"
                                    >
                                      <div>
                                        <h5 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                          {ex.title}
                                        </h5>
                                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                          <strong>Given:</strong> {ex.problem}
                                        </p>
                                      </div>

                                      <div className="space-y-1.5">
                                        {ex.steps.map((st, sIdx) => (
                                          <div
                                            key={sIdx}
                                            className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs"
                                          >
                                            <span className="font-bold text-cyan-800 dark:text-cyan-400 block text-[10px] font-mono uppercase mb-0.5">
                                              {st.label}
                                            </span>
                                            <span className="font-mono text-slate-800 dark:text-slate-200">
                                              {st.calculation}
                                            </span>
                                          </div>
                                        ))}
                                      </div>

                                      <div className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-mono font-bold text-emerald-900 dark:text-emerald-300">
                                        Result: {ex.result}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Structured Component / Procedure Cards */}
                            {sec.subItems && sec.subItems.length > 0 && (
                              <div
                                className={
                                  sec.subItemsLayout === "grid-2"
                                    ? "grid sm:grid-cols-2 gap-3"
                                    : "space-y-3"
                                }
                              >
                                {sec.subItems.map((item, sIdx) => (
                                  <div
                                    key={sIdx}
                                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="space-y-1">
                                        {item.badge && (
                                          <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                                            {item.badge}
                                          </span>
                                        )}
                                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                                          {item.title}
                                        </h4>
                                      </div>
                                    </div>

                                    {item.description && (
                                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                        {item.description}
                                      </p>
                                    )}

                                    {item.details && item.details.length > 0 && (
                                      <div className="space-y-2 pt-1">
                                        {item.details.map((det, dIdx) => {
                                          const toneClass =
                                            det.tone === "emerald"
                                              ? "bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-200"
                                              : det.tone === "cyan"
                                              ? "bg-cyan-50/80 dark:bg-cyan-950/35 border-cyan-200 dark:border-cyan-800/70 text-cyan-950 dark:text-cyan-200"
                                              : det.tone === "amber"
                                              ? "bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200"
                                              : det.tone === "rose"
                                              ? "bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200"
                                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300";

                                          return (
                                            <div
                                              key={dIdx}
                                              className={`p-2.5 rounded-lg border text-xs leading-relaxed ${toneClass}`}
                                            >
                                              <span className="font-bold block text-[11px] uppercase tracking-wide opacity-80 mb-0.5">
                                                {det.label}
                                              </span>
                                              <span>{det.value}</span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Interactive Cockpit Scenario Drill (e.g. RPM & Manifold Pressure Corrections) */}
                            {sec.scenarioDrill && sec.scenarioDrill.scenarios.length > 0 && (() => {
                              const drill = sec.scenarioDrill;
                              const selectedId = activeScenarioIds[sec.id] || drill.scenarios[0].id;
                              const activeScenario =
                                drill.scenarios.find((s) => s.id === selectedId) || drill.scenarios[0];

                              return (
                                <div className="p-4 rounded-xl bg-indigo-900 text-white border border-indigo-950 space-y-3.5 shadow-sm">
                                  <div>
                                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                                      Interactive Scenario Drill
                                    </div>
                                    <h4 className="text-sm font-black text-white mt-0.5">
                                      {drill.title}
                                    </h4>
                                    <p className="text-xs text-slate-300 mt-0.5">{drill.prompt}</p>
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {drill.scenarios.map((sc) => {
                                      const isSelected = sc.id === activeScenario.id;
                                      return (
                                        <button
                                          key={sc.id}
                                          type="button"
                                          onClick={() =>
                                            setActiveScenarioIds((prev) => ({
                                              ...prev,
                                              [sec.id]: sc.id,
                                            }))
                                          }
                                          className={`px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer border ${
                                            isSelected
                                              ? "bg-cyan-500 text-indigo-950 border-cyan-400 font-black shadow-glow"
                                              : "bg-indigo-950/70 text-slate-200 border-indigo-800 hover:border-cyan-500/60"
                                          }`}
                                        >
                                          <div className="text-[10px] font-mono uppercase opacity-75">
                                            {sc.conditionBadge}
                                          </div>
                                          <div className="text-xs font-bold mt-0.5 leading-tight">
                                            {sc.label}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <div className="p-3.5 rounded-xl bg-indigo-950/80 border border-cyan-500/30 space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="text-xs font-black text-cyan-400">
                                        Required Input: {activeScenario.actionTitle}
                                      </span>
                                      {activeScenario.directionHint && (
                                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                                          {activeScenario.directionHint}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-200 leading-relaxed">
                                      {activeScenario.actionDetail}
                                    </p>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Interactive 4-Stroke Engine Cycle Stepper */}
                            {sec.cycleSteps && sec.cycleSteps.length > 0 && (() => {
                              const steps = sec.cycleSteps;
                              const isAllMode = Boolean(showAllCycleSteps[sec.id]);
                              const currentIdx = Math.min(
                                Math.max(0, activeCycleStep[sec.id] ?? 0),
                                steps.length - 1
                              );
                              const stepsToRender = isAllMode ? steps : [steps[currentIdx]];

                              return (
                                <div className="space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {steps.map((st, idx) => {
                                        const isActive = !isAllMode && idx === currentIdx;
                                        return (
                                          <button
                                            key={st.stepNumber}
                                            type="button"
                                            onClick={() => {
                                              setShowAllCycleSteps((prev) => ({ ...prev, [sec.id]: false }));
                                              setActiveCycleStep((prev) => ({ ...prev, [sec.id]: idx }));
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                                              isActive
                                                ? "bg-indigo-900 text-cyan-400 border-indigo-950 shadow-xs"
                                                : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-400"
                                            }`}
                                          >
                                            {st.stepNumber}. {st.title.replace(" Stroke", "")}
                                          </button>
                                        );
                                      })}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setShowAllCycleSteps((prev) => ({
                                          ...prev,
                                          [sec.id]: !prev[sec.id],
                                        }))
                                      }
                                      className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                                    >
                                      {isAllMode ? "Step-by-Step View" : "View All 4 Strokes"}
                                    </button>
                                  </div>

                                  <div className="space-y-3">
                                    {stepsToRender.map((st) => (
                                      <div
                                        key={st.stepNumber}
                                        className="p-4 rounded-xl border border-cyan-200/80 dark:border-cyan-900/70 bg-slate-50/80 dark:bg-slate-800/50 space-y-3"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex items-center gap-2">
                                            <span className="w-7 h-7 rounded-lg bg-indigo-900 text-cyan-400 font-mono text-xs font-black flex items-center justify-center">
                                              0{st.stepNumber}
                                            </span>
                                            <h4 className="text-sm font-black text-slate-900 dark:text-white">
                                              {st.title}
                                            </h4>
                                          </div>
                                          {st.timingHighlight && (
                                            <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-900 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                                              {st.timingHighlight}
                                            </span>
                                          )}
                                        </div>

                                        <div className="grid sm:grid-cols-3 gap-2 text-xs">
                                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                            <span className="text-[10px] font-mono uppercase font-bold text-slate-400 block">
                                              Piston Travel
                                            </span>
                                            <span className="font-bold text-slate-800 dark:text-slate-100">
                                              {st.pistonTravel}
                                            </span>
                                          </div>
                                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                            <span className="text-[10px] font-mono uppercase font-bold text-slate-400 block">
                                              Intake Valve
                                            </span>
                                            <span
                                              className={`font-bold ${
                                                st.intakeValve.toUpperCase().includes("OPEN")
                                                  ? "text-emerald-700 dark:text-emerald-400"
                                                  : "text-slate-700 dark:text-slate-300"
                                              }`}
                                            >
                                              {st.intakeValve}
                                            </span>
                                          </div>
                                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                            <span className="text-[10px] font-mono uppercase font-bold text-slate-400 block">
                                              Exhaust Valve
                                            </span>
                                            <span
                                              className={`font-bold ${
                                                st.exhaustValve.toUpperCase().startsWith("OPEN")
                                                  ? "text-amber-700 dark:text-amber-400"
                                                  : "text-slate-700 dark:text-slate-300"
                                              }`}
                                            >
                                              {st.exhaustValve}
                                            </span>
                                          </div>
                                        </div>

                                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                          {st.event}
                                        </p>

                                        {st.extraNotes && st.extraNotes.length > 0 && (
                                          <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                                            <div className="text-[10px] font-mono font-bold uppercase text-emerald-800 dark:text-emerald-300">
                                              Benefits of Valve Overlap
                                            </div>
                                            <ul className="space-y-1">
                                              {st.extraNotes.map((note, nIdx) => (
                                                <li
                                                  key={nIdx}
                                                  className="text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2"
                                                >
                                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                                                  <span>{note}</span>
                                                </li>
                                              ))}
                                            </ul>
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>

                                  {!isAllMode && (
                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setActiveCycleStep((prev) => ({
                                            ...prev,
                                            [sec.id]: (currentIdx - 1 + steps.length) % steps.length,
                                          }))
                                        }
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-cyan-400 cursor-pointer"
                                      >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                        <span>Previous Stroke</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setActiveCycleStep((prev) => ({
                                            ...prev,
                                            [sec.id]: (currentIdx + 1) % steps.length,
                                          }))
                                        }
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-bold cursor-pointer"
                                      >
                                        <span>Next Stroke</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Structured Reference / Comparison Table */}
                            {sec.table && (
                              <div className="space-y-2">
                                {sec.table.caption && (
                                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    {sec.table.caption}
                                  </h4>
                                )}
                                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                                  <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                      <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                        {sec.table.headers.map((header, hIdx) => (
                                          <th
                                            key={hIdx}
                                            className={`py-2.5 px-3.5 font-bold uppercase tracking-wider text-[10px] ${
                                              sec.table?.variant === "comparison" && hIdx === 0
                                                ? "text-emerald-800 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40"
                                                : sec.table?.variant === "comparison" && hIdx === 1
                                                ? "text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/40"
                                                : "text-slate-700 dark:text-slate-200"
                                            }`}
                                          >
                                            {header}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900">
                                      {sec.table.rows.map((row, rIdx) => (
                                        <tr
                                          key={rIdx}
                                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                                        >
                                          {row.map((cell, cIdx) => (
                                            <td
                                              key={cIdx}
                                              className={`py-3 px-3.5 align-top leading-relaxed ${
                                                cIdx === 0 && sec.table?.variant !== "comparison"
                                                  ? "font-bold text-slate-900 dark:text-white whitespace-normal sm:min-w-[170px]"
                                                  : "text-slate-700 dark:text-slate-300"
                                              }`}
                                            >
                                              {cell}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {/* Aviation Callout Box */}
                            {sec.callout && (
                              <div
                                className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                                  sec.callout.type === "caution"
                                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200"
                                    : sec.callout.type === "flight-link"
                                    ? "bg-cyan-50 dark:bg-cyan-950/40 border-cyan-300 dark:border-cyan-800 text-cyan-950 dark:text-cyan-200"
                                    : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                                }`}
                              >
                                <div className="font-bold flex items-center gap-1.5">
                                  {sec.callout.type === "caution" ? (
                                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                                  ) : sec.callout.type === "flight-link" ? (
                                    <Compass className="w-3.5 h-3.5 text-cyan-600" />
                                  ) : (
                                    <Lightbulb className="w-3.5 h-3.5 text-cyan-600" />
                                  )}
                                  <span>{sec.callout.title}</span>
                                </div>
                                <p className="leading-relaxed opacity-90">{sec.callout.body}</p>
                              </div>
                            )}

                            {/* Interactive Key Terms Flash-Cards */}
                            {sec.keyTerms && sec.keyTerms.length > 0 && (
                              <div className="space-y-2">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Interactive Key Terms (Click to Reveal)
                                </h4>
                                <div className="grid sm:grid-cols-2 gap-2">
                                  {sec.keyTerms.map((kt, ktIdx) => {
                                    const termKey = `${sec.id}:${ktIdx}`;
                                    const isRevealed = Boolean(revealedTerms[termKey]);
                                    return (
                                      <button
                                        key={termKey}
                                        type="button"
                                        onClick={() =>
                                          setRevealedTerms((prev) => ({
                                            ...prev,
                                            [termKey]: !prev[termKey],
                                          }))
                                        }
                                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-cyan-400 text-left transition-all cursor-pointer"
                                      >
                                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-white">
                                          <span>{kt.term}</span>
                                          <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400">
                                            {isRevealed ? "Hide" : "Reveal"}
                                          </span>
                                        </div>
                                        {isRevealed && (
                                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                                            {kt.definition}
                                          </p>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Inline Quick Self-Check Quiz */}
                            {sec.quickCheck && (
                              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                                <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-cyan-700 dark:text-cyan-400">
                                  <HelpCircle className="w-3.5 h-3.5" />
                                  <span>Quick Knowledge Check</span>
                                </div>
                                <p className="text-xs font-bold text-slate-900 dark:text-white">
                                  {sec.quickCheck.question}
                                </p>
                                <div className="space-y-1.5">
                                  {sec.quickCheck.options.map((opt, oIdx) => {
                                    const picked = quickCheckSelections[sec.id];
                                    const hasAnswered = picked !== undefined;
                                    const isPicked = picked === oIdx;
                                    const isCorrect = oIdx === sec.quickCheck!.correctIndex;

                                    return (
                                      <button
                                        key={oIdx}
                                        type="button"
                                        onClick={() =>
                                          setQuickCheckSelections((prev) => ({
                                            ...prev,
                                            [sec.id]: oIdx,
                                          }))
                                        }
                                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                                          !hasAnswered
                                            ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-cyan-400 text-slate-700 dark:text-slate-200"
                                            : isCorrect
                                            ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-bold"
                                            : isPicked
                                            ? "bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-200"
                                            : "bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-400"
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                                {quickCheckSelections[sec.id] !== undefined && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 leading-relaxed">
                                    <strong>Explanation:</strong> {sec.quickCheck.explanation}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Unit Footer Controls */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => handleToggleReviewed(sec.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                  isReviewed
                                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-cyan-50 hover:text-cyan-800"
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{isReviewed ? "Marked as Reviewed" : "Mark Section Reviewed"}</span>
                              </button>

                              <Link
                                href={`/student/practice?subject=${currentSubject.code}`}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline"
                              >
                                <span>Practice questions on this subject</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        )}
                      </article>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Official SACAA Syllabus Chapters Reference (shown when curated briefing is active) */}
          {overviewMeta?.customSections && overviewMeta.customSections.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
              <button
                type="button"
                onClick={() => setShowOfficialChapters((prev) => !prev)}
                className="w-full p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-cyan-700 dark:text-cyan-400 flex items-center justify-center flex-shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-black text-indigo-950 dark:text-white">
                      Full SACAA Exam Syllabus Chapters ({currentSubject.subTopics.length} Chapters)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Expand to view every official chapter tested in the {displayTitle} SACAA sitting
                    </div>
                  </div>
                </div>
                {showOfficialChapters ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {showOfficialChapters && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 grid sm:grid-cols-2 gap-2.5 animate-fadeIn">
                  {currentSubject.subTopics.map((sub, idx) => (
                    <div
                      key={sub.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-1"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {idx + 1}. {sub.name}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {sub.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sticky Companion Column (4 cols) */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          {/* Quick Multi-Note Study Notes Card (Top of Companion Column) */}
          <SubjectNotesCard
            userId={profile?.id}
            subjectCode={currentSubject.code}
            displayTitle={displayTitle}
            onOpenDrawer={() => setIsNotesDrawerOpen(true)}
          />

          {/* Flight Exercise Alignment Card */}
          {overviewMeta && overviewMeta.flightExerciseLinks.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 shadow-card space-y-3.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-900 text-cyan-400 flex items-center justify-center flex-shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950 dark:text-white">
                    Flight Exercise Alignment
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    How this theory applies in the cockpit
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {overviewMeta.flightExerciseLinks.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1"
                  >
                    <div className="text-xs font-bold text-cyan-800 dark:text-cyan-300">
                      {item.exercise}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.connection}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick-Jump Outline */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950 dark:text-white">
                {overviewMeta?.contentStatus === "READY" ? "Briefing Outline" : "Unit Outline"}
              </h3>
              <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                {reviewedCount}/{sections.length} done
              </span>
            </div>

            <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
              {sections.map((sec, idx) => {
                const isDone = reviewedSet.has(sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleJumpToSection(sec.id)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <span
                      className={`min-w-5 h-5 px-1 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-mono font-bold ${
                        isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {isDone ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : sec.sectionCode || idx + 1}
                    </span>
                    <span
                      className={`truncate ${
                        isDone
                          ? "text-emerald-800 dark:text-emerald-300 font-semibold"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {sec.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ready to Practice / Ask Tutor */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 shadow-card space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950 dark:text-white">
              Ready to Apply This Subject?
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Once you&apos;ve reviewed the overview, test your understanding or ask the Ground Tutor.
            </p>
            <div className="space-y-2 pt-1">
              <Link
                href={`/student/practice?subject=${currentSubject.code}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-xs"
              >
                <BookOpenCheck className="w-4 h-4" />
                <span>Practice {displayTitle}</span>
              </Link>
              <Link
                href={`/student/mock-exam?subject=${currentSubject.code}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors"
              >
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Take SACAA Timed Mock</span>
              </Link>
              <Link
                href="/student/ai-tutor"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-400 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors"
              >
                <Bot className="w-4 h-4 text-emerald-600" />
                <span>Ask RAG Ground Tutor</span>
              </Link>
            </div>
          </div>
        </aside>
      </div>
      )}

      {/* Bottom Recommended Sequence Navigation */}
      <nav
        aria-label="Recommended syllabus sequence navigation"
        className="grid sm:grid-cols-2 gap-4 pt-2"
      >
        {prevSubject ? (
          <Link
            href={`/student/subject/${prevSubject.code}`}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 hover:border-cyan-400 shadow-xs flex items-center gap-3.5 transition-all group"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-cyan-500 group-hover:text-indigo-950 flex items-center justify-center flex-shrink-0 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400">
                Previous in Sequence · Step {String(seqNum - 1).padStart(2, "0")}
              </div>
              <div className="text-sm font-black text-slate-900 dark:text-white truncate group-hover:text-cyan-700 dark:group-hover:text-cyan-400 transition-colors">
                {getSubjectOverviewMeta(prevSubject.code)?.displayTitle || prevSubject.name}
              </div>
            </div>
          </Link>
        ) : (
          <Link
            href="/student/dashboard"
            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 hover:border-cyan-400 shadow-xs flex items-center gap-3.5 transition-all group"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-cyan-500 group-hover:text-indigo-950 flex items-center justify-center flex-shrink-0 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400">
                Study Roadmap
              </div>
              <div className="text-sm font-black text-slate-900 dark:text-white">
                Back to Full Study Overview
              </div>
            </div>
          </Link>
        )}

        {nextSubject ? (
          <Link
            href={`/student/subject/${nextSubject.code}`}
            className="p-4 rounded-2xl bg-indigo-900 text-white border border-indigo-950 hover:bg-indigo-800 shadow-sm flex items-center justify-between gap-3.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase text-cyan-300">
                Next Recommended Subject · Step {String(seqNum + 1).padStart(2, "0")}
              </div>
              <div className="text-sm font-black text-white truncate">
                {getSubjectOverviewMeta(nextSubject.code)?.displayTitle || nextSubject.name}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-cyan-500 text-indigo-950 flex items-center justify-center flex-shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-5 h-5" />
            </div>
          </Link>
        ) : (
          <Link
            href="/student/dashboard"
            className="p-4 rounded-2xl bg-indigo-900 text-white border border-indigo-950 hover:bg-indigo-800 shadow-sm flex items-center justify-between gap-3.5 transition-all group"
          >
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-cyan-300">
                Sequence Complete · Step 08 of 08
              </div>
              <div className="text-sm font-black text-white">
                Return to Study Overview
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-cyan-500 text-indigo-950 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </Link>
        )}
      </nav>

      {/* Always-accessible Floating Quick Note Button & Slide-Over Drawer */}
      <FloatingQuickNoteButton
        userId={profile?.id}
        subjectCode={currentSubject.code}
        onClick={() => setIsNotesDrawerOpen(true)}
      />
      <SubjectNotesDrawer
        isOpen={isNotesDrawerOpen}
        onClose={() => setIsNotesDrawerOpen(false)}
        userId={profile?.id}
        subjectCode={currentSubject.code}
        displayTitle={displayTitle}
      />
    </div>
  );
}
