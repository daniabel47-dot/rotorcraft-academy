"use client";

import React, { useState } from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { SubjectCode, AtoStudentSummary } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { triggerOfficialPrint } from "@/lib/contentSecurity";
import { formatStudyHoursDuration } from "@/lib/utils";
import { 
  X, 
  Printer, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Award, 
  BookOpen, 
  Users, 
  ChevronRight, 
  TrendingUp, 
  TrendingDown, 
  FileText, 
  ShieldCheck,
  AlertCircle,
  Sparkles,
  ExternalLink
} from "lucide-react";

interface AtoSubjectReportModalProps {
  subjectCode: SubjectCode | null;
  isOpen: boolean;
  onClose: () => void;
  students: AtoStudentSummary[];
  flightSchoolName?: string;
  onOpenDossier?: (student: any) => void;
}

export function AtoSubjectReportModal({
  subjectCode,
  isOpen,
  onClose,
  students,
  flightSchoolName,
  onOpenDossier,
}: AtoSubjectReportModalProps) {
  const [activeCode, setActiveCode] = useState<SubjectCode | null>(subjectCode);

  // Sync active code when modal opens or prop changes
  React.useEffect(() => {
    if (subjectCode) {
      setActiveCode(subjectCode);
    }
  }, [subjectCode]);

  if (!isOpen || !activeCode) return null;

  const currentSubject = SUBJECTS.find((s) => s.code === activeCode) || SUBJECTS[0];

  // Calculate cohort performance in this specific subject
  const cadetPerformances = students.map((s) => {
    const score = s.subject_scores ? s.subject_scores[activeCode] ?? 0 : 0;
    const isPassing = score >= 75;
    return {
      student: s,
      score,
      isPassing,
    };
  });

  const totalCadets = students.length;
  const failingCadets = cadetPerformances.filter((cp) => !cp.isPassing);
  const passingCadets = cadetPerformances.filter((cp) => cp.isPassing);
  const totalScoreSum = cadetPerformances.reduce((acc, cp) => acc + cp.score, 0);
  const avgScore = totalCadets > 0 ? parseFloat((totalScoreSum / totalCadets).toFixed(1)) : 0;
  const passRate = totalCadets > 0 ? Math.round((passingCadets.length / totalCadets) * 100) : 0;

  const handlePrint = () => {
    triggerOfficialPrint();
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose} maxWidth="max-w-4xl" className="p-0 overflow-hidden print:max-w-none print:shadow-none">
      <div className="bg-white dark:bg-slate-900 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-canvas-border dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex items-start justify-between gap-4 sticky top-0 z-20 backdrop-blur-sm print:hidden">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                {currentSubject.code}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {flightSchoolName || "ATO Ground School Supervision"}
              </span>
              <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                avgScore >= 75
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700"
                  : "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700"
              }`}>
                {avgScore >= 75 ? "Benchmark Cleared (≥ 75%)" : "Deficit Focus Area (< 75%)"}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
              {currentSubject.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl line-clamp-2">
              {currentSubject.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Print Subject Audit Report"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close Report (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 8-Subject Navigation Switcher Bar (Quick Cycling) */}
        <div className="px-6 py-2.5 bg-slate-100/80 dark:bg-slate-800/60 border-b border-canvas-border dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto print:hidden">
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 shrink-0 mr-1">
            Subjects:
          </span>
          {SUBJECTS.map((s) => {
            if (s.isComingSoon) {
              return (
                <span
                  key={s.code}
                  title={`${s.name} — Coming Soon`}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900/50 text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 cursor-not-allowed"
                >
                  <span>{s.code}</span>
                  <span className="text-[9px] font-mono uppercase font-bold text-amber-700 dark:text-amber-400">
                    Coming Soon
                  </span>
                </span>
              );
            }
            const isActive = s.code === activeCode;
            const subScore = students.length > 0
              ? parseFloat((students.reduce((acc, st) => acc + (st.subject_scores ? st.subject_scores[s.code] || 0 : 0), 0) / students.length).toFixed(0))
              : 0;
            return (
              <button
                key={s.code}
                type="button"
                onClick={() => setActiveCode(s.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? "bg-indigo-900 text-cyan-400 shadow-sm"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                }`}
              >
                <span>{s.code}</span>
                <span className={`text-[10px] font-mono ${isActive ? "text-cyan-300" : subScore >= 75 ? "text-emerald-600" : "text-amber-600"}`}>
                  {subScore}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Report Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                <span>Cohort Average</span>
                <Award className="w-3.5 h-3.5 text-indigo-500" />
              </div>
              <div className={`font-mono text-2xl font-black ${
                avgScore >= 75 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
              }`}>
                {avgScore}%
              </div>
              <div className="text-[10px] text-slate-500 mt-1 font-mono">
                SACAA Benchmark: 75%
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                <span>Cleared Students</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {passingCadets.length} <span className="text-sm font-normal text-slate-400">/ {totalCadets}</span>
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-1 font-medium">
                {passRate}% Ready for CAA
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                <span>Deficit Focus</span>
                <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <div className={`font-mono text-2xl font-black ${
                failingCadets.length > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
              }`}>
                {failingCadets.length} <span className="text-sm font-normal text-slate-400">Students</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                {failingCadets.length > 0 ? "Below 75% Benchmark" : "Zero Deficits Detected"}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                <span>Exam Format</span>
                <Clock className="w-3.5 h-3.5 text-cyan-500" />
              </div>
              <div className="font-mono text-lg font-bold text-slate-800 dark:text-slate-100">
                {currentSubject.sacaaQuestionCount || 30} Qs • {currentSubject.timeLimitMinutes || 45}m
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                SACAA CAR Part 61.02
              </div>
            </div>
          </div>

          {/* Progress Indicator Bar */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Cohort Average vs SACAA Passing Benchmark</span>
              <span className="font-mono font-bold">{avgScore}% achieved (Target: ≥ 75%)</span>
            </div>
            <div className="relative w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  avgScore >= 75 ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{ width: `${Math.min(avgScore, 100)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10"
                style={{ left: "75%" }}
                title="SACAA 75% Pass Benchmark"
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>0%</span>
              <span className="text-rose-500 font-bold">75% Mandatory SACAA Pass Benchmark</span>
              <span>100%</span>
            </div>
          </div>

          {/* Section: Students Performance Breakdown in This Subject */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-indigo-950 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Enrolled Students Performance — {currentSubject.shortName}</span>
              </h3>
              <span className="text-xs text-slate-500 font-medium font-mono">
                {cadetPerformances.length} Students Enrolled
              </span>
            </div>

            {cadetPerformances.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No Students Currently Enrolled in Cohort</p>
                <p className="text-xs text-slate-500 mt-1">Invite students to this flight school to start tracking ground school progress.</p>
              </div>
            ) : (
              <div className="border border-canvas-border dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-canvas-border dark:border-slate-800 font-semibold text-slate-600 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Student Name & SPL</th>
                        <th className="py-3 px-4">Subject Score</th>
                        <th className="py-3 px-4">Readiness Status</th>
                        <th className="py-3 px-4 text-center">Study Volume</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {cadetPerformances.map(({ student, score, isPassing }) => (
                        <tr key={student.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-slate-100">{student.name}</div>
                            <div className="text-[11px] font-mono text-slate-500">{student.email}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className={`font-mono font-bold text-sm ${
                                isPassing ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                              }`}>
                                {score}%
                              </span>
                              <div className="w-20 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isPassing ? "bg-emerald-500" : "bg-rose-500"}`}
                                  style={{ width: `${Math.min(score, 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border font-mono ${
                              isPassing
                                ? "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700"
                                : "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700"
                            }`}>
                              {isPassing ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Ready (≥ 75%)</span>
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                                  <span>Deficit (&lt; 75%)</span>
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono text-slate-600 dark:text-slate-400 text-xs">
                            <div>{student.completedMocks || 0} Mocks</div>
                            <div className="text-[10px] text-slate-400">{formatStudyHoursDuration(student.totalStudyHours || 0)} total</div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {onOpenDossier && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenDossier(student);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-900 dark:text-cyan-400 font-bold text-xs transition-colors cursor-pointer"
                              >
                                <span>Dossier</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Section: Official SACAA Syllabus Sub-Topic Breakdown */}
          {currentSubject.subTopics && currentSubject.subTopics.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-bold text-indigo-950 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cyan-600" />
                <span>SACAA Theoretical Syllabus Matrix ({currentSubject.subTopics.length} Focus Areas)</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentSubject.subTopics.map((st, idx) => (
                  <div
                    key={st.id || idx}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-start gap-3"
                  >
                    <div className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 text-indigo-900 dark:text-cyan-400 font-mono text-xs font-bold shrink-0">
                      {(idx + 1).toString().padStart(2, "0")}
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                        {st.name}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {st.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section: CFI Remediation Guidance */}
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-bold text-indigo-950 dark:text-cyan-300">
                CFI Ground Instruction Action Directive
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {avgScore < 75
                  ? `Cohort average in ${currentSubject.name} is currently below the mandatory 75% SACAA clearance benchmark. Recommended action: schedule a dedicated ground theory review addressing key syllabus topics before signing off students for SACAA examination sittings.`
                  : `Cohort performance meets or exceeds the mandatory 75% SACAA benchmark across ${currentSubject.name}. Students achieving ≥ 75% are academically eligible for Chief Flight Instructor examination clearance.`}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-canvas-border dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between sticky bottom-0 z-20 print:hidden">
          <span className="text-xs text-slate-500 font-mono">
            SACAA PPL(H) Theoretical Syllabus • Part 61
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 font-bold text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
