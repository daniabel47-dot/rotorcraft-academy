"use client";

import React from "react";
import { AtoStudentSummary, SchoolBrandingConfig } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { FileText, CheckCircle2, XCircle } from "lucide-react";

interface CertificateProps {
  student: AtoStudentSummary;
  schoolBranding?: SchoolBrandingConfig | null;
  allowCustomBranding?: boolean;
  onPrint?: () => void;
}

export function SacaaClearanceCertificate({
  student,
  schoolBranding,
  allowCustomBranding = false,
  onPrint,
}: CertificateProps) {
  const isEligible = student.overallScore >= 75;
  const issueDate = new Date().toLocaleDateString("en-ZA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const activeBranding = allowCustomBranding ? schoolBranding || undefined : undefined;
  const accentColor = activeBranding?.accentColor || "#1e1b4b";
  const headerTitle =
    activeBranding?.certificateTitle?.trim() || "Approved Training Organization (ATO)";
  const headerSubtitle =
    activeBranding?.certificateTagline?.trim() ||
    "SACAA PPL(H) Ground Theory Readiness Clearance Certificate";
  const signatoryName =
    activeBranding?.signatoryName?.trim() || "Chief Flight Instructor (Authorized ATO Signatory)";
  const signatoryTitle =
    activeBranding?.signatoryTitle?.trim() || "Authorized ATO Signatory / CFI";
  const signatoryLicense =
    activeBranding?.signatoryLicense?.trim() || "SACAA Grade II / Grade I Helicopter Instructor";

  return (
    <div className="bg-white p-8 max-w-4xl mx-auto rounded-xl border border-slate-300 shadow-lg text-slate-900 print:shadow-none print:border-none print:p-0">
      {/* Official Header */}
      <div
        className="border-b-2 pb-6 text-center relative"
        style={{ borderColor: accentColor }}
      >
        <div className="flex justify-center mb-3">
          {activeBranding?.logoDataUrl ? (
            <div className="flex flex-col items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeBranding.logoDataUrl}
                alt={student.flightSchool || "Flight School Logo"}
                className="max-h-16 max-w-[220px] object-contain"
              />
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Powered by Rotorcraft Academy • Custom ATO Branded Certificate
              </span>
            </div>
          ) : (
            <BrandLogo size="xl" surface="certificate" interactive={false} />
          )}
        </div>
        <h1
          className="text-2xl font-black tracking-tight uppercase"
          style={{ color: accentColor }}
        >
          {headerTitle}
        </h1>
        <h2 className="text-lg font-bold text-slate-700 tracking-wide mt-0.5">
          {headerSubtitle}
        </h2>
        <p className="text-xs text-slate-500 font-mono mt-1">
          ISSUED UNDER SOUTH AFRICAN CIVIL AVIATION REGULATIONS (CAR 2011) PART 61.02
        </p>

        {isEligible ? (
          <div className="absolute right-0 top-0 hidden sm:flex flex-col items-center p-2 rounded-lg border border-emerald-500 bg-emerald-50 text-emerald-800">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mb-0.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">OFFICIALLY CLEARED</span>
            <span className="text-xs font-mono font-black">{student.overallScore.toFixed(1)}%</span>
          </div>
        ) : (
          <div className="absolute right-0 top-0 hidden sm:flex flex-col items-center p-2 rounded-lg border border-red-500 bg-red-50 text-red-800">
            <XCircle className="w-6 h-6 text-red-600 mb-0.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">CLEARANCE FAILED</span>
            <span className="text-xs font-mono font-black">{student.overallScore.toFixed(1)}%</span>
          </div>
        )}
      </div>

      {/* Student Details */}
      <div className="my-6 grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
        <div>
          <span className="text-slate-500 block uppercase text-[10px] font-semibold">Candidate Full Name</span>
          <span className="font-bold text-slate-900 text-sm">{student.name}</span>
        </div>
        <div>
          <span className="text-slate-500 block uppercase text-[10px] font-semibold">Candidate ID / Email</span>
          <span className="font-mono text-slate-800">{student.email}</span>
        </div>
        <div>
          <span className="text-slate-500 block uppercase text-[10px] font-semibold">ATO Accreditation</span>
          <span className="font-bold text-slate-900 truncate block">
            {student.flightSchool || (student.ato_id ? `${student.ato_id.replace("_", " ")} (Flight Academy)` : "ATO 0184 (Pretoria Heli)")}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block uppercase text-[10px] font-semibold">Clearance Date</span>
          <span className="font-mono text-slate-800">{issueDate}</span>
        </div>
      </div>

      {/* Syllabi Breakdown Table */}
      <div className="mb-6">
        <h3
          className="text-xs font-bold uppercase tracking-wider mb-2"
          style={{ color: accentColor }}
        >
          SACAA 8-Subject Examination Readiness Record (Pass Threshold: ≥ 75%)
        </h3>
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                <th className="py-2.5 px-3">Subject Code</th>
                <th className="py-2.5 px-3">Subject Description</th>
                <th className="py-2.5 px-3 text-center">Benchmark</th>
                <th className="py-2.5 px-3 text-center">Score</th>
                <th className="py-2.5 px-3 text-right">Clearance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SUBJECTS.map((subj) => {
                const score = student.subject_scores[subj.code] || 0;
                const passed = score >= 75;
                if (subj.isComingSoon) {
                  return (
                    <tr key={subj.code} className="bg-slate-50/60 text-slate-400">
                      <td className="py-2 px-3 font-mono font-bold text-slate-500">{subj.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-500">{subj.name}</td>
                      <td className="py-2 px-3 text-center font-mono text-slate-400">—</td>
                      <td className="py-2 px-3 text-center font-mono font-bold text-slate-400">—</td>
                      <td className="py-2 px-3 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase">
                          Coming Soon
                        </span>
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={subj.code} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono font-bold" style={{ color: accentColor }}>
                      {subj.code}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-800">{subj.name}</td>
                    <td className="py-2 px-3 text-center font-mono text-slate-500">75%</td>
                    <td className={`py-2 px-3 text-center font-mono font-bold ${passed ? "text-emerald-700" : "text-red-700"}`}>
                      {score}%
                    </td>
                    <td className="py-2 px-3 text-right">
                      {passed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> SATISFIED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                          BELOW BENCHMARK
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

      {/* Certification Attestation */}
      <div
        className={`p-4 rounded-lg border text-xs mb-8 leading-relaxed ${
          isEligible
            ? "bg-indigo-50/60 border-indigo-100 text-indigo-950"
            : "bg-red-50/60 border-red-200 text-red-950"
        }`}
      >
        <p className="font-semibold mb-1">Chief Flight Instructor (CFI) Endorsement Statement:</p>
        <p>
          {isEligible
            ? "I hereby certify that the student pilot named herein has completed the specialized rotary-wing ground training curriculum mandated by the SACAA PPL(H) theoretical syllabus, has demonstrated consistent proficiency in all 8 prescribed subjects with an aggregate score exceeding 75%, and is certified ready to sit for the official SACAA PPL(H) electronic examinations."
            : "Clearance Withheld / Failed: The student pilot has not yet achieved the mandatory 75% SACAA readiness threshold across the prescribed theoretical syllabus. Further ground school instruction, mock examination retakes, and knowledge remediation are required prior to official SACAA examination clearance."}
        </p>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-12 pt-4 border-t border-slate-200 text-xs">
        <div>
          <div className="h-10 border-b border-dashed border-slate-400 mb-1 flex items-end font-serif italic text-slate-700">
            {signatoryName}
          </div>
          <span className="font-bold text-slate-800 block">{signatoryTitle}</span>
          <span className="text-slate-500 text-[10px]">License: {signatoryLicense}</span>
        </div>
        <div>
          <div className="h-10 border-b border-dashed border-slate-400 mb-1 flex items-end font-serif italic text-slate-700">
            {student.name}
          </div>
          <span className="font-bold text-slate-800 block">Student Pilot Signature</span>
          <span className="text-slate-500 text-[10px]">Declaration of Independent Study</span>
        </div>
      </div>

      {activeBranding?.footerNote && (
        <div className="mt-6 pt-3 border-t border-slate-100 text-center text-[10px] font-mono text-slate-500">
          {activeBranding.footerNote}
        </div>
      )}

      {/* Print Trigger */}
      {onPrint && (
        <div className="mt-8 pt-4 border-t border-slate-200 flex justify-end print:hidden">
          <button
            onClick={onPrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-semibold text-xs shadow transition-all cursor-pointer"
            style={{ backgroundColor: accentColor }}
          >
            <FileText className="w-4 h-4" />
            Download / Print Official PDF Clearance
          </button>
        </div>
      )}
    </div>
  );
}
