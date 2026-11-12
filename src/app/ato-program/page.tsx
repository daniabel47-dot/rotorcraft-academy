"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navigation/Navbar";
import { 
  Building2, 
  Users, 
  FileCheck, 
  Award, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  ChevronRight,
  Sparkles
} from "lucide-react";

export default function AtoProgramPage() {
  const bundles = [
    {
      name: "Cadet Cohort Pass",
      seats: "10 Student Seats",
      price: "R 14,500",
      validity: "12 Months Pool Validity",
      features: [
        "Full access to 8 SACAA PPL(H) subjects",
        "Dedicated ATO CFI Dashboard",
        "Automated Ground Readiness PDF Sign-Offs",
        "Direct RAG AI Ground Tutor for all cadets",
        "Cohort Average Pass Tracking",
      ],
      popular: false,
    },
    {
      name: "Flight School Pro",
      seats: "25 Student Seats",
      price: "R 32,500",
      validity: "12 Months Pool Validity",
      features: [
        "Everything in Cadet Cohort",
        "Custom Flight School Branding on Certificates",
        "Instructor Performance Analytics by Subject",
        "Priority Customer & Syllabus Support",
        "Instant Seat Reallocation for Graduated Students",
      ],
      popular: true,
    },
    {
      name: "Academy Enterprise",
      seats: "50+ Student Seats",
      price: "Custom ATO Quote",
      validity: "Multi-Year / Ongoing",
      features: [
        "Unlimited Instructor Accounts",
        "Dedicated Account Specialist",
        "Custom Internal Question Bank Ingestion",
        "API Integration with School Flight Management Systems",
        "Quarterly CAA Syllabus Review Briefings",
      ],
      popular: false,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {/* Banner */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-900 text-cyan-400 text-xs font-semibold mb-4">
            <Building2 className="w-3.5 h-3.5" />
            <span>Approved Training Organization (ATO) Partnership</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-indigo-950 tracking-tight">
            Certify Your Helicopter Cadets with Complete Confidence
          </h1>
          <p className="mt-4 text-slate-600 text-sm sm:text-base leading-relaxed">
            Eliminate exam failures and ground school guesswork. Equip your helicopter flight academy with real-time student cohort monitoring and one-click SACAA CAR 61.02 Ground Theory Clearance Reports.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <Link
              href="/ato/dashboard"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-900 text-white font-bold text-xs hover:bg-indigo-800 transition-colors shadow-sm"
            >
              <Building2 className="w-4 h-4 text-cyan-400" />
              <span>Explore Live ATO Dashboard</span>
              <ChevronRight className="w-3.5 h-3.5 text-cyan-400" />
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="bg-white p-6 rounded-2xl border border-canvas-border shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-600 flex items-center justify-center mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-indigo-950 text-base mb-2">Cohort Progress Oversight</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Monitor individual student mock exam scores, completed study hours, and historical moving averages across all 8 helicopter ground subjects in real-time.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-canvas-border shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-4">
              <FileCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-indigo-950 text-base mb-2">Automated CAA Clearance PDF</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              When a cadet consistently achieves ≥ 75% on mock exams, the system automatically activates official SACAA Ground Theory Clearance sign-off reports ready for instructor signature.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-canvas-border shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5 text-cyan-500" />
            </div>
            <h3 className="font-bold text-indigo-950 text-base mb-2">Bulk License Management</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Issue instant student passes via email invitation links or activation codes. Transfer seats as older students pass CAA exams and graduate.
            </p>
          </div>
        </div>

        {/* Pricing Bundles */}
        <div className="mb-12">
          <h2 className="text-center text-2xl font-black text-indigo-950 tracking-tight mb-8">
            ATO Bulk License Tiers
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {bundles.map((b, idx) => (
              <div
                key={idx}
                className={`bg-white rounded-2xl p-6 border flex flex-col justify-between ${
                  b.popular ? "border-cyan-500 shadow-md ring-2 ring-cyan-500/20" : "border-slate-200 shadow-xs"
                }`}
              >
                <div>
                  {b.popular && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-500 text-indigo-950 font-mono text-[10px] font-bold uppercase tracking-wider mb-2">
                      Most Popular For Flight Schools
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-indigo-950">{b.name}</h3>
                  <div className="text-xs font-semibold text-cyan-600 mb-3">{b.seats}</div>
                  <div className="text-3xl font-black font-mono text-indigo-950 mb-1">{b.price}</div>
                  <div className="text-xs text-slate-500 mb-6">{b.validity}</div>

                  <ul className="space-y-2.5 text-xs text-slate-700 mb-6">
                    {b.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/ato/dashboard"
                  className={`w-full py-2.5 px-4 rounded-xl text-center text-xs font-bold transition-all ${
                    b.popular
                      ? "bg-cyan-500 text-indigo-950 hover:bg-cyan-400 shadow-sm"
                      : "bg-indigo-900 text-white hover:bg-indigo-800"
                  }`}
                >
                  Manage / Provision Seats
                </Link>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
