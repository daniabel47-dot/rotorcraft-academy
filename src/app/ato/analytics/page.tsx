"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { UserManager } from "@/lib/userManager";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { TelemetryManager } from "@/lib/telemetry";
import { SUBJECTS } from "@/lib/data/subjects";
import { MOCK_ATO_STUDENTS } from "@/lib/data/mockStore";
import { PackageLockedPanel } from "@/components/ato/PackageLockedPanel";
import { PackageTier, SubjectCode, UserProfile } from "@/types";
import {
  BarChart3,
  Users,
  Award,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  UserCheck,
  Filter,
  ArrowRight,
} from "lucide-react";

interface InstructorRow {
  instructorId: string;
  instructorName: string;
  instructorEmail: string;
  instructorTitle: string;
  studentCount: number;
  clearedCount: number;
  overallAverage: number;
  totalMocks: number;
  subjectAverages: Record<string, number>;
  weakestSubject?: { code: string; shortName: string; score: number };
  strongestSubject?: { code: string; shortName: string; score: number };
  students: Array<{
    id: string;
    name: string;
    email: string;
    overallScore: number;
    completedMocks: number;
    isGraduated?: boolean;
  }>;
}

export default function AtoInstructorAnalyticsPage() {
  const [activeAto, setActiveAto] = useState<UserProfile>(() => UserManager.getActiveAtoUser());
  const [packageTier, setPackageTier] = useState<PackageTier>("ATO_COHORT");
  const [canViewAnalytics, setCanViewAnalytics] = useState(false);
  const [instructors, setInstructors] = useState<UserProfile[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<SubjectCode | "ALL">("ALL");
  const [selectedInstructorId, setSelectedInstructorId] = useState<string>("ALL");

  useEffect(() => {
    const sync = () => {
      const ato = UserManager.getActiveAtoUser();
      setActiveAto(ato);
      const pkg = UserManager.getPackageContextForUser(ato);
      setPackageTier(pkg.entitlements.tier);
      setCanViewAnalytics(pkg.entitlements.features.instructorSubjectAnalytics);

      const seatStats = UserManager.getAtoSeatStats(ato);
      setInstructors(seatStats.allAtoStaff);
      setStudents(seatStats.enrolledStudents);
    };

    sync();
    Promise.all([
      SchoolManager.fetchSchoolsFromServer(),
      UserManager.fetchUsersFromServer(),
    ])
      .then(sync)
      .catch(() => {});

    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_telemetry_updated", sync);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_telemetry_updated", sync);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, sync);
    };
  }, []);

  const activeSubjects = useMemo(
    () => SUBJECTS.filter((s) => !s.isComingSoon),
    []
  );

  const instructorAnalytics: InstructorRow[] = useMemo(() => {
    const instructorMap = new Map<string, UserProfile>();
    for (const inst of instructors) {
      instructorMap.set(inst.id, inst);
    }

    // Group students by assignedInstructorId -> createdBy -> primary ATO
    const grouped = new Map<string, UserProfile[]>();
    for (const inst of instructors) {
      grouped.set(inst.id, []);
    }

    for (const student of students) {
      const targetId =
        (student.assignedInstructorId && instructorMap.has(student.assignedInstructorId)
          ? student.assignedInstructorId
          : undefined) ||
        (student.createdBy && instructorMap.has(student.createdBy)
          ? student.createdBy
          : undefined) ||
        activeAto.id;

      if (!grouped.has(targetId)) {
        grouped.set(targetId, []);
      }
      grouped.get(targetId)!.push(student);
    }

    const rows: InstructorRow[] = [];

    grouped.forEach((assignedStudents, instId) => {
      const inst = instructorMap.get(instId) || (instId === activeAto.id ? activeAto : undefined);
      const instructorName = inst?.name || "Unassigned / School Pool";
      const instructorEmail = inst?.email || "";
      const instructorTitle = inst?.companyTitle || (inst?.isSuperAto ? "Chief Flight Instructor (Super ATO)" : "Flight Instructor");

      const subjectSums: Record<string, { sum: number; count: number }> = {};
      SUBJECTS.forEach((s) => {
        subjectSums[s.code] = { sum: 0, count: 0 };
      });

      let overallSum = 0;
      let totalMocks = 0;
      let clearedCount = 0;

      const studentSummaries = assignedStudents.map((u) => {
        const telScores = TelemetryManager.getSubjectScores(u.id);
        const telSessions = TelemetryManager.getTestSessions(u.id);
        const hasReal =
          telSessions.length > 0 ||
          Object.values(telScores).some((s) => (s.totalAnswered || 0) > 0);
        const isDemoSeed =
          UserManager.isDemoUser(u) && MOCK_ATO_STUDENTS.some((s) => s.id === u.id);
        const demoSummary = isDemoSeed
          ? MOCK_ATO_STUDENTS.find((s) => s.id === u.id)
          : undefined;

        let overallScore = 0;
        let completedMocks = 0;
        const subjectMap: Record<string, number> = {};

        if (hasReal) {
          overallScore = TelemetryManager.getOverallAverage(u.id);
          completedMocks = telSessions.filter((s) => s.mode === "MOCK").length;
          Object.entries(telScores).forEach(([code, data]) => {
            subjectMap[code] = data.score;
          });
        } else if (demoSummary) {
          overallScore = demoSummary.overallScore;
          completedMocks = demoSummary.completedMocks;
          Object.assign(subjectMap, demoSummary.subject_scores);
        }

        overallSum += overallScore;
        totalMocks += completedMocks;
        if (overallScore >= 75) clearedCount += 1;

        SUBJECTS.forEach((subj) => {
          const val = subjectMap[subj.code] ?? 0;
          subjectSums[subj.code].sum += val;
          subjectSums[subj.code].count += 1;
        });

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          overallScore,
          completedMocks,
          isGraduated: u.isGraduated,
        };
      });

      const subjectAverages: Record<string, number> = {};
      let weakest: { code: string; shortName: string; score: number } | undefined;
      let strongest: { code: string; shortName: string; score: number } | undefined;

      SUBJECTS.forEach((subj) => {
        const bucket = subjectSums[subj.code];
        const avg =
          bucket && bucket.count > 0
            ? parseFloat((bucket.sum / bucket.count).toFixed(1))
            : 0;
        subjectAverages[subj.code] = avg;

        if (!subj.isComingSoon && assignedStudents.length > 0) {
          if (!weakest || avg < weakest.score) {
            weakest = { code: subj.code, shortName: subj.shortName, score: avg };
          }
          if (!strongest || avg > strongest.score) {
            strongest = { code: subj.code, shortName: subj.shortName, score: avg };
          }
        }
      });

      rows.push({
        instructorId: instId,
        instructorName,
        instructorEmail,
        instructorTitle,
        studentCount: assignedStudents.length,
        clearedCount,
        overallAverage:
          assignedStudents.length > 0
            ? parseFloat((overallSum / assignedStudents.length).toFixed(1))
            : 0,
        totalMocks,
        subjectAverages,
        weakestSubject: weakest,
        strongestSubject: strongest,
        students: studentSummaries,
      });
    });

    return rows.sort((a, b) => b.overallAverage - a.overallAverage);
  }, [instructors, students, activeAto]);

  const filteredRows = useMemo(() => {
    if (selectedInstructorId === "ALL") return instructorAnalytics;
    return instructorAnalytics.filter((r) => r.instructorId === selectedInstructorId);
  }, [instructorAnalytics, selectedInstructorId]);

  const displayedSubjects = useMemo(() => {
    if (selectedSubjectFilter === "ALL") return activeSubjects;
    return activeSubjects.filter((s) => s.code === selectedSubjectFilter);
  }, [activeSubjects, selectedSubjectFilter]);

  if (!canViewAnalytics) {
    return (
      <div className="space-y-6 pb-12">
        <PackageLockedPanel
          currentTier={packageTier}
          requiredTier="ATO_PRO"
          featureTitle="Instructor Performance Analytics by Subject"
          featureDescription="Compare pass rates, student readiness, and subject-by-subject scores across every instructor in your flight school to pinpoint syllabus gaps early."
          highlights={[
            "Instructor-by-instructor breakdown across all 8 SACAA PPL(H) subjects",
            "Automatic highlighting of weakest & strongest ground school subjects per CFI",
            "Assign and reassign students to supervising instructors on the Student Roster",
            "Includes Custom Certificate Branding, Priority Support & Instant Seat Reallocation",
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              Flight School Pro &amp; Enterprise
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-indigo-700 dark:text-cyan-400">
              {activeAto.flightSchool || activeAto.ato_name || "Flight Academy"}
            </span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-cyan-600" />
            <span>Instructor Performance Analytics by Subject</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track ground school pass averages per instructor across every SACAA PPL(H) subject and spot coaching opportunities early.
          </p>
        </div>

        <Link
          href="/ato/students"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs transition-colors flex-shrink-0"
        >
          <UserCheck className="w-4 h-4" />
          <span>Assign Students to Instructors</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
          <Filter className="w-4 h-4 text-cyan-600" />
          <span>Filters:</span>
        </div>
        <select
          value={selectedInstructorId}
          onChange={(e) => setSelectedInstructorId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold"
        >
          <option value="ALL">All Instructors ({instructorAnalytics.length})</option>
          {instructorAnalytics.map((r) => (
            <option key={r.instructorId} value={r.instructorId}>
              {r.instructorName} ({r.studentCount} students)
            </option>
          ))}
        </select>

        <select
          value={selectedSubjectFilter}
          onChange={(e) => setSelectedSubjectFilter(e.target.value as SubjectCode | "ALL")}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold"
        >
          <option value="ALL">All Active SACAA Subjects ({activeSubjects.length})</option>
          {activeSubjects.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code} — {s.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Active Instructors</span>
            <Users className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">
            {instructorAnalytics.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Supervising PPL(H) ground cohorts</div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Attributed Students</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">
            {students.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Tracked across all instructors</div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Top Instructor Avg</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-mono text-3xl font-black text-emerald-600">
            {instructorAnalytics.length > 0 ? `${instructorAnalytics[0].overallAverage}%` : "0%"}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 truncate">
            {instructorAnalytics[0]?.instructorName || "No data yet"}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-canvas-border dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>SACAA Pass Benchmark</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="font-mono text-3xl font-black text-indigo-950 dark:text-white">75%</div>
          <div className="text-[11px] text-slate-400 mt-1">Minimum clearance standard</div>
        </div>
      </div>

      {/* Instructor x Subject Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-indigo-950 dark:text-white uppercase tracking-wider">
              Subject Performance Matrix by Instructor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Green ≥ 75% (SACAA Cleared) • Amber 60–74% (Approaching) • Red &lt; 60% (Needs Remediation)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-4 font-bold">Instructor</th>
                <th className="py-3 px-3 text-center font-bold">Students</th>
                <th className="py-3 px-3 text-center font-bold">Overall Avg</th>
                {displayedSubjects.map((subj) => (
                  <th key={subj.code} className="py-3 px-2.5 text-center font-mono font-bold">
                    {subj.code.replace("_H", "")}
                  </th>
                ))}
                <th className="py-3 px-4 text-right font-bold">Focus Area</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={displayedSubjects.length + 4} className="py-10 text-center text-slate-400">
                    No instructors or assigned students found yet.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.instructorId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-indigo-950 dark:text-white">{row.instructorName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {row.instructorTitle} {row.instructorEmail ? `• ${row.instructorEmail}` : ""}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-200">
                      {row.studentCount}
                      <div className="text-[10px] font-normal text-emerald-600">
                        {row.clearedCount} cleared
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-1 rounded-lg font-mono font-black ${
                          row.overallAverage >= 75
                            ? "bg-emerald-100 text-emerald-800"
                            : row.overallAverage >= 60
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {row.overallAverage}%
                      </span>
                    </td>
                    {displayedSubjects.map((subj) => {
                      const val = row.subjectAverages[subj.code] ?? 0;
                      const badgeCls =
                        row.studentCount === 0
                          ? "bg-slate-100 text-slate-400"
                          : val >= 75
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : val >= 60
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200";
                      return (
                        <td key={subj.code} className="py-3.5 px-2.5 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded font-mono font-bold text-[11px] ${badgeCls}`}>
                            {row.studentCount === 0 ? "—" : `${val}%`}
                          </span>
                        </td>
                      );
                    })}
                    <td className="py-3.5 px-4 text-right">
                      {row.weakestSubject && row.weakestSubject.score < 75 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                          <AlertTriangle className="w-3 h-3" />
                          <span>
                            {row.weakestSubject.shortName} ({row.weakestSubject.score}%)
                          </span>
                        </span>
                      ) : row.studentCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>All Subjects ≥ 75%</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">No students</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
