"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getAtoStudents, MOCK_ATO_STUDENTS } from "@/lib/data/mockStore";
import { ProfileManager } from "@/lib/profileManager";
import { SacaaClearanceCertificate } from "@/components/certificate/SacaaClearanceCertificate";
import { FileCheck, ShieldCheck, Printer, ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { TelemetryManager } from "@/lib/telemetry";

function AtoReportsContent() {
  const searchParams = useSearchParams();
  const studentIdParam = searchParams.get("studentId");

  const [students, setStudents] = useState(getAtoStudents);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    studentIdParam || MOCK_ATO_STUDENTS[0].id
  );

  useEffect(() => {
    const sync = () => {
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

  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) || students[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner (Hidden when printing) */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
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
            Select an enrolled cadet to preview, certify, and export their official SACAA ground school clearance documentation.
          </p>
        </div>

        {/* Student Selector */}
        {students.length > 0 ? (
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:border-cyan-500"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.overallScore.toFixed(1)}% - {s.overallScore >= 75 ? "CLEARED" : "IN PROGRESS"})
                </option>
              ))}
            </select>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs transition-colors shadow-glow"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-400 font-mono italic">
            0 Cadets Enrolled
          </div>
        )}
      </div>

      {/* Official Certificate Component */}
      <div className="py-4">
        {selectedStudent ? (
          <SacaaClearanceCertificate
            student={selectedStudent}
            onPrint={handlePrint}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-canvas-border p-12 text-center text-slate-500 shadow-card">
            <FileCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-indigo-950">No Enrolled Cadets Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              There are currently no student cadets enrolled on this account. Once students complete ground school preparation and achieve ≥ 75%, clearance certificates will be generated here.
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
