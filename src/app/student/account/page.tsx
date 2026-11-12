"use client";

import React from "react";
import Link from "next/link";
import { MOCK_USERS } from "@/lib/data/mockStore";
import { 
  User, 
  ShieldCheck, 
  Flame, 
  Building2, 
  Clock, 
  CreditCard, 
  Lock,
  LogOut
} from "lucide-react";

export default function StudentAccountPage() {
  const student = MOCK_USERS.student;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      <div className="bg-white rounded-2xl border border-canvas-border p-6 sm:p-8 shadow-card">
        <div className="flex items-center gap-4 pb-6 border-b border-canvas-border">
          <div className="w-16 h-16 rounded-2xl bg-indigo-900 text-cyan-400 flex items-center justify-center font-bold text-xl border-2 border-cyan-400/40 shadow-sm">
            CM
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
                {student.name}
              </h1>
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                VERIFIED PPL(H) CADET
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{student.email}</p>
          </div>
        </div>

        {/* Access Pass Status */}
        <div className="py-6 border-b border-canvas-border grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Flame className="w-4 h-4 text-cyan-500" />
              <span>Current Subscription Tier</span>
            </div>
            <div className="font-bold text-base text-slate-900">
              6-Month SACAA Student Pass
            </div>
            <div className="text-[11px] font-mono text-cyan-700 font-semibold mt-1">
              154 Days Remaining (Expires May 2027)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Building2 className="w-4 h-4 text-indigo-900" />
              <span>Enrolled Flight School (ATO)</span>
            </div>
            <div className="font-bold text-base text-slate-900">
              Pretoria Helicopter Training Academy
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              SACAA ATO Accreditation: ATO 0184
            </div>
          </div>
        </div>

        {/* Security & Concurrent Session Notice (PRD 3.3) */}
        <div className="pt-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-500" />
            Security & Device Policy
          </h3>
          <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-950 leading-relaxed">
            <p className="font-semibold mb-1">Single-Cadet Concurrent Session Protection Active</p>
            <p className="text-slate-600">
              In accordance with SACAA ATO audit requirements, each student pass is strictly bound to one active test session. Simultaneous logins from multiple devices are blocked to protect exam integrity.
            </p>
          </div>

          <div className="flex justify-end pt-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs border border-red-200 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Active Session</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
