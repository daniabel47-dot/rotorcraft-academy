"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MOCK_ATO_STUDENTS } from "@/lib/data/mockStore";
import { SacaaClearanceCertificate } from "@/components/certificate/SacaaClearanceCertificate";
import { FileCheck, ShieldCheck, Printer, ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";

function AtoReportsContent() {
  const searchParams = useSearchParams();
  const studentIdParam = searchParams.get("studentId");

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    studentIdParam || MOCK_ATO_STUDENTS[0].id
  );

  const selectedStudent =
    MOCK_ATO_STUDENTS.find((s) => s.id === selectedStudentId) || MOCK_ATO_STUDENTS[0];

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
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:border-cyan-500"
          >
            {MOCK_ATO_STUDENTS.map((s) => (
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
      </div>

      {/* Official Certificate Component */}
      <div className="py-4">
        <SacaaClearanceCertificate
          student={selectedStudent}
          onPrint={handlePrint}
        />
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
