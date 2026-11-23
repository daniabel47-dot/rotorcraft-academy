"use client";

import React from "react";
import Link from "next/link";
import { getAtoStudents } from "@/lib/data/mockStore";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { 
  Building2, 
  Users, 
  FileCheck, 
  Award, 
  TrendingUp, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  ExternalLink,
  Plus,
  Ban
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";
import { TelemetryManager } from "@/lib/telemetry";
import { StudentPerformanceDossierModal } from "@/components/dossier/StudentPerformanceDossierModal";

export default function AtoDashboardPage() {
  const [students, setStudents] = React.useState(getAtoStudents);
  const [activeAto, setActiveAto] = React.useState(() => UserManager.getActiveAtoUser());
  const [dossierStudent, setDossierStudent] = React.useState<any | null>(null);
  const canAddStudents = activeAto ? activeAto.canAddUsers !== false : true;

  React.useEffect(() => {
    const sync = () => {
      setActiveAto(UserManager.getActiveAtoUser());
      const avg = TelemetryManager.getOverallAverage();
      const sessions = TelemetryManager.getTestSessions();
      const scores = TelemetryManager.getSubjectScores();
      const hours = TelemetryManager.getTotalStudyHours();
      const profile = ProfileManager.getProfile();

      setStudents((prev) =>
        prev.map((s, idx) => {
          if (idx === 0 || s.id === "usr_student_01") {
            const subjectScoreMap: any = {};
            Object.values(scores).forEach((item: any) => {
              subjectScoreMap[item.code] = item.score;
            });
            return {
              ...s,
              name: profile.name || s.name,
              email: profile.email || s.email,
              overallScore: avg > 0 ? avg : s.overallScore,
              completedMocks: s.completedMocks + sessions.filter((x) => x.mode === "MOCK").length,
              totalStudyHours: parseFloat((s.totalStudyHours + hours).toFixed(1)),
              readiness_status: avg >= 75 ? "EXAM_READY" : "APPROACHING",
              subject_scores: { ...s.subject_scores, ...subjectScoreMap },
            };
          }
          return s;
        })
      );
    };

    sync();
    window.addEventListener("rotorcraft_telemetry_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_telemetry_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
    };
  }, []);

  const totalStudents = students.length;
  const avgCohortScore = totalStudents > 0
    ? (students.reduce((acc, s) => acc + s.overallScore, 0) / totalStudents).toFixed(1)
    : "0.0";
  const totalMocks = students.reduce((acc, s) => acc + s.completedMocks, 0);
  const clearedStudents = students.filter((s) => s.readiness_status === "EXAM_READY").length;

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
              ATO 0184
            </span>
            <span className="text-xs text-slate-500 font-semibold">Chief Flight Instructor Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-indigo-950 tracking-tight">
            Pretoria Helicopter Training Academy
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            SACAA PPL(H) Ground School Cadets Progress & Readiness Certification
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canAddStudents ? (
            <Link
              href="/ato/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Invite New Cadet</span>
            </Link>
          ) : (
            <Link
              href="/ato/students"
              title="Cadet enrollment is restricted for your ATO account (Cant add users)"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold text-xs border border-slate-300 dark:border-slate-700"
            >
              <Ban className="w-4 h-4 text-slate-400" />
              <span>Cadet Enrollment (Locked)</span>
            </Link>
          )}

          <Link
            href="/ato/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-sm"
          >
            <FileCheck className="w-4 h-4" />
            <span>Export Clearance PDFs</span>
          </Link>
        </div>
      </div>

      {/* Overview Analytics (PRD 9.5) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Enrolled Cadets</span>
            <Users className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950">{totalStudents}</div>
          <div className="text-[11px] text-slate-400 mt-1">4 of 10 seats allocated</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Cohort Average Pass Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono text-3xl font-black text-emerald-600">{avgCohortScore}%</div>
          <div className="text-[11px] text-slate-400 mt-1">CAA Benchmark: ≥ 75.0%</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Timed Mocks Logged</span>
            <Award className="w-4 h-4 text-indigo-900" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950">{totalMocks}</div>
          <div className="text-[11px] text-slate-400 mt-1">Full 8-subject simulations</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-canvas-border shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-2">
            <span>Ready for CAA Exam</span>
            <CheckCircle2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="font-mono text-3xl font-black text-cyan-600">{clearedStudents} / {totalStudents}</div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">Eligible for CFI clearance</div>
        </div>
      </div>

      {/* Student Roster Data Table (PRD 9.5) */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-card overflow-hidden">
        <div className="p-6 border-b border-canvas-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-indigo-950">
              Active Student Cohort Roster & Sign-off Eligibility
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Clearance certification is unlocked automatically when overall average is ≥ 75%.
            </p>
          </div>
          <Link
            href="/ato/reports"
            className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1"
          >
            Batch Clearance <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-6">Student Cadet</th>
                <th className="py-3.5 px-4">Pass Expiry</th>
                <th className="py-3.5 px-4 text-center">Mocks</th>
                <th className="py-3.5 px-4 text-center">Study Time</th>
                <th className="py-3.5 px-4 text-center">Overall Avg</th>
                <th className="py-3.5 px-4 text-center">CAA Status</th>
                <th className="py-3.5 px-6 text-right">Clearance Sign-off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => {
                const isCleared = student.overallScore >= 75;
                return (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => setDossierStudent(student)}
                        className="font-bold text-slate-900 text-sm hover:text-cyan-600 transition-colors flex items-center gap-1.5 cursor-pointer text-left group"
                        title="Click cadet name to view 8-subject performance & test records"
                      >
                        <span className="group-hover:underline">{student.name}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-cyan-500 opacity-60" />
                      </button>
                      <div className="text-[11px] text-slate-500 font-mono">{student.email}</div>
                    </td>
                    <td className="py-4 px-4 font-mono text-slate-600">
                      {student.daysRemaining} days left
                    </td>
                    <td className="py-4 px-4 text-center font-mono font-bold text-slate-800">
                      {student.completedMocks}
                    </td>
                    <td className="py-4 px-4 text-center font-mono text-slate-600">
                      {student.totalStudyHours} hrs
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`font-mono font-bold text-xs px-2.5 py-1 rounded border ${formatScoreBg(student.overallScore)}`}>
                        {student.overallScore.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {isCleared ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> EXAM READY
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          <AlertCircle className="w-3 h-3" /> IN TRAINING
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {isCleared ? (
                        <Link
                          href={`/ato/reports?studentId=${student.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-xs"
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>Export PDF Sign-Off</span>
                        </Link>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Locked (&lt;75%)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Performance Dossier Modal (8 Core PPL-H Subjects & Test Records) */}
      <StudentPerformanceDossierModal
        student={dossierStudent}
        isOpen={!!dossierStudent}
        onClose={() => setDossierStudent(null)}
      />
    </div>
  );
}
