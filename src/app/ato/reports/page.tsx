"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MOCK_ATO_STUDENTS } from "@/lib/data/mockStore";
import { ProfileManager } from "@/lib/profileManager";
import { UserManager } from "@/lib/userManager";
import { SacaaClearanceCertificate } from "@/components/certificate/SacaaClearanceCertificate";
import { AtoStudentSummary } from "@/types";
import { FileCheck, Printer, CheckCircle2, X, Palette, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { TelemetryManager } from "@/lib/telemetry";
import { triggerOfficialPrint } from "@/lib/contentSecurity";
import { SchoolManager, SCHOOLS_UPDATED_EVENT } from "@/lib/schoolManager";
import { RegisteredSchool } from "@/types";

function AtoReportsContent() {
  const searchParams = useSearchParams();
  const studentIdParam = searchParams.get("studentId");

  const [students, setStudents] = useState<AtoStudentSummary[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(studentIdParam || "");
  const [activeSchool, setActiveSchool] = useState<RegisteredSchool | undefined>(undefined);
  const [allowCustomBranding, setAllowCustomBranding] = useState(false);
  const [packageName, setPackageName] = useState("Student Cohort Pass");

  const activityRef = React.useRef<Record<string, any>>({});

  useEffect(() => {
    const buildMapped = (actMap: Record<string, any>) => {
      const currentAto = UserManager.getActiveAtoUser();
      const pkgCtx = UserManager.getPackageContextForUser(currentAto);
      setActiveSchool(pkgCtx.school);
      setAllowCustomBranding(pkgCtx.entitlements.features.customCertificateBranding);
      setPackageName(pkgCtx.entitlements.definition.name);

      const cadetUsers = UserManager.getStudentsForAto(currentAto);

      const mapped: AtoStudentSummary[] = cadetUsers.map((u) => {
        const expiry = u.access_expires_at ? new Date(u.access_expires_at).getTime() : 0;
        const diff = expiry - Date.now();
        const daysRemaining = diff <= 0 ? 0 : Math.ceil(diff / (1000 * 60 * 60 * 24));

        const serverAct = actMap[u.id];
        const serverTel = serverAct?.telemetrySummary;
        const serverTimeSecs = serverAct?.timeBreakdown?.totalSeconds || 0;

        const telScores = TelemetryManager.getSubjectScores(u.id);
        const telSessions = TelemetryManager.getTestSessions(u.id);
        const localAnswered = Object.values(telScores).reduce((acc, s) => acc + (s.totalAnswered || 0), 0);
        const localHasTests = telSessions.length > 0 || localAnswered > 0;
        const serverHasTests = Boolean(serverTel && (serverTel.totalSessions > 0 || serverTel.totalAnswered > 0));
        const localTimeSecs = TelemetryManager.getTotalActualStudySeconds(u.id);
        const totalStudySeconds = Math.max(serverTimeSecs, localTimeSecs);

        const isDemoSeed = UserManager.isDemoUser(u) && MOCK_ATO_STUDENTS.some((s) => s.id === u.id);
        const demoSummary = isDemoSeed ? MOCK_ATO_STUDENTS.find((s) => s.id === u.id) : undefined;

        let overallScore = 0;
        let completedMocks = 0;
        let totalStudyHours =
          totalStudySeconds > 0 ? parseFloat((totalStudySeconds / 3600).toFixed(2)) : 0;
        let subjectScoresMap: Record<string, number> = {
          POF_H: 0, ATG_H: 0, FPP_H: 0, ALW_H: 0, MET_H: 0, HP_H: 0, NAV_H: 0, COM_H: 0,
        };

        if (serverHasTests && (!localHasTests || (serverTel.totalAnswered >= localAnswered && serverTel.totalSessions >= telSessions.length))) {
          overallScore = serverTel.overallScore;
          completedMocks = serverTel.completedMocks;
          Object.entries(serverTel.subjectScores || {}).forEach(([code, data]: [string, any]) => {
            subjectScoresMap[code] = data.score;
          });
        } else if (localHasTests) {
          overallScore = TelemetryManager.getOverallAverage(u.id);
          completedMocks = telSessions.filter((s) => s.mode === "MOCK").length;
          Object.entries(telScores).forEach(([code, data]) => {
            subjectScoresMap[code] = data.score;
          });
        } else if (isDemoSeed && demoSummary) {
          overallScore = demoSummary.overallScore;
          completedMocks = demoSummary.completedMocks;
          if (totalStudyHours <= 0) totalStudyHours = demoSummary.totalStudyHours;
          subjectScoresMap = demoSummary.subject_scores;
        }

        const hasRealData = serverHasTests || localHasTests || totalStudySeconds > 0;

        return {
          id: u.id,
          name: u.name,
          email: u.email,
          password: u.password || u.initialPassword,
          enrolledDate: u.createdAt ? u.createdAt.split("T")[0] : "2026-11-13",
          daysRemaining,
          overallScore,
          completedMocks,
          totalStudyHours,
          readiness_status: u.readiness_status || (hasRealData ? (overallScore >= 75 ? "EXAM_READY" : "APPROACHING") : isDemoSeed && demoSummary ? demoSummary.readiness_status : "NOT_READY"),
          subject_scores: subjectScoresMap,
          assignedSubjects: u.assignedSubjects && u.assignedSubjects.length > 0 ? u.assignedSubjects : [],
          status: u.status || "ACTIVE",
          statusReason: u.statusReason,
          flightSchool: u.flightSchool || u.ato_name,
          ato_id: u.ato_id,
          isGraduated: u.isGraduated,
          graduatedAt: u.graduatedAt,
        };
      });

      setStudents(mapped);
      if (mapped.length > 0) {
        setSelectedStudentId((prev) => {
          if (prev && mapped.some((s) => s.id === prev)) return prev;
          if (studentIdParam && mapped.some((s) => s.id === studentIdParam)) return studentIdParam;
          return mapped[0].id;
        });
      } else {
        setSelectedStudentId("");
      }
      return cadetUsers.map((u) => u.id);
    };

    const sync = () => {
      const ids = buildMapped(activityRef.current);
      if (ids.length > 0) {
        fetch(`/api/admin/user-activity?userIds=${encodeURIComponent(ids.join(","))}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.activityByUserId && typeof data.activityByUserId === "object") {
              activityRef.current = data.activityByUserId;
              buildMapped(data.activityByUserId);
            }
          })
          .catch(() => {});
      }
    };

    sync();
    SchoolManager.fetchSchoolsFromServer().then(sync).catch(() => {});
    window.addEventListener("rotorcraft_telemetry_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener(SCHOOLS_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener("rotorcraft_telemetry_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener(SCHOOLS_UPDATED_EVENT, sync);
    };
  }, [studentIdParam]);

  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) || students[0];

  const handlePrint = () => {
    triggerOfficialPrint();
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner (Hidden when printing) */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              SACAA CAR 61.02 Compliance
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-emerald-700">Official Readiness Verification</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Ground Theory Clearance Reports (PDF)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select an enrolled student to preview, certify, and export their official SACAA ground school clearance documentation.
          </p>
        </div>

        {/* Student Selector */}
        {students.length > 0 ? (
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:border-cyan-500"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.overallScore.toFixed(1)}% - {s.isGraduated ? "GRADUATED" : s.overallScore >= 75 ? "OFFICIALLY CLEARED" : "CLEARANCE FAILED"})
                </option>
              ))}
            </select>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-glow cursor-pointer flex-shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>

            <Link
              href="/ato/dashboard"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-slate-400 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors shadow-xs cursor-pointer flex-shrink-0"
              title="Close Report (Return to ATO Dashboard)"
              aria-label="Close Report"
            >
              <X className="w-4 h-4 text-slate-500" />
              <span>Close</span>
            </Link>
          </div>
        ) : (
          <div className="text-xs text-slate-400 font-mono italic">
            0 Students Enrolled
          </div>
        )}
      </div>

      {/* Custom Certificate Branding Status Bar (Pro+ vs Cohort) */}
      <div className="print:hidden">
        {allowCustomBranding ? (
          <div className="p-4 rounded-xl bg-cyan-50/70 border border-cyan-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-cyan-950">
              <Sparkles className="w-4 h-4 text-cyan-600 flex-shrink-0" />
              <span>
                <strong>Custom Flight School Branding Active ({packageName}):</strong> Your school logo, accent color, and CFI signatory details are applied to exported PDFs.
              </span>
            </div>
            <Link
              href="/ato/account?tab=BRANDING"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs flex-shrink-0"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Customize Certificate Branding</span>
            </Link>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-slate-700">
              <Lock className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>
                <strong>Standard Rotorcraft Certificate ({packageName}):</strong> Custom Flight School Branding on Certificates (custom school logo, colors &amp; CFI signatory) is unlocked on <strong>Flight School Pro</strong> and <strong>Academy Enterprise</strong>.
              </span>
            </div>
            <Link
              href="/ato/account"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex-shrink-0"
            >
              <span>View Package</span>
            </Link>
          </div>
        )}
      </div>

      {/* Official Certificate Component */}
      <div className="py-4">
        {selectedStudent ? (
          <SacaaClearanceCertificate
            student={selectedStudent}
            schoolBranding={activeSchool?.branding}
            allowCustomBranding={allowCustomBranding}
            onPrint={handlePrint}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-canvas-border p-12 text-center text-slate-500 shadow-card">
            <FileCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-indigo-950">No Enrolled Students Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              There are currently no students enrolled on this account. Once students complete ground school preparation and achieve ≥ 75%, clearance certificates will be generated here.
            </p>
            <div className="mt-4">
              <Link
                href="/ato/students"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-900 text-cyan-400 font-bold text-xs"
              >
                <span>Go to Students Directory</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AtoReportsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading certificate preview...</div>}>
      <AtoReportsContent />
    </Suspense>
  );
}
