"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { getAtoStudents } from "@/lib/data/mockStore";
import { ProfileManager } from "@/lib/profileManager";
import { AtoStudentSummary } from "@/types";
import { 
  Users, 
  UserPlus, 
  Mail, 
  Send, 
  CheckCircle2, 
  Clock, 
  Award, 
  FileCheck,
  ChevronRight
} from "lucide-react";
import { formatScoreBg } from "@/lib/utils";

export default function AtoStudentsPage() {
  const [students, setStudents] = useState<AtoStudentSummary[]>(getAtoStudents);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState(false);

  useEffect(() => {
    const sync = () => {
      const profile = ProfileManager.getProfile();
      setStudents((prev) =>
        prev.map((s, idx) =>
          idx === 0 || s.id === "usr_student_01"
            ? { ...s, name: profile.name || s.name, email: profile.email || s.email }
            : s
        )
      );
    };

    sync();
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_users_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_users_updated", sync);
    };
  }, []);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail || !inviteName) return;

    const newStudent: AtoStudentSummary = {
      id: `usr_student_${Date.now()}`,
      name: inviteName,
      email: inviteEmail,
      enrolledDate: new Date().toISOString().split("T")[0],
      daysRemaining: 180,
      overallScore: 0,
      completedMocks: 0,
      totalStudyHours: 0,
      readiness_status: "NOT_READY",
      subject_scores: {
        POF_H: 0,
        ATG_H: 0,
        FPP_H: 0,
        ALW_H: 0,
        MET_H: 0,
        HP_H: 0,
        NAV_H: 0,
        COM_H: 0,
      },
    };

    setStudents((prev) => [newStudent, ...prev]);
    setInviteEmail("");
    setInviteName("");
    setInviteSuccess(true);
    setTimeout(() => setInviteSuccess(false), 4000);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
            Flight School Cohort
          </span>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Student Roster & License Seat Allocation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your enrolled cadets, monitor study validity windows, and issue bulk access passes.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center gap-4 font-mono">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase">Active Seats</span>
            <span className="font-bold text-indigo-950 text-base">{students.length} / 10 Used</span>
          </div>
          <div className="h-8 w-[1px] bg-slate-200"></div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase">Seats Available</span>
            <span className="font-bold text-cyan-600 text-base">{10 - students.length} Left</span>
          </div>
        </div>
      </div>

      {/* Invite Cadet Box */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 mb-3 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-cyan-600" />
          Assign Flight School Seat to New Helicopter Cadet
        </h3>

        {inviteSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Pass provisioned! Instant activation link dispatched to student email.</span>
          </div>
        )}

        <form onSubmit={handleInvite} className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Cadet Full Name (e.g. Johan Botha)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
          />
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="cadet@email.co.za"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <Send className="w-4 h-4" />
            <span>Issue 180-Day Seat</span>
          </button>
        </form>
      </div>

      {/* Roster Cards List */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-card overflow-hidden">
        <div className="p-6 border-b border-canvas-border">
          <h3 className="font-bold text-indigo-950 text-base">Active Enrolled Cadets ({students.length})</h3>
        </div>

        <div className="divide-y divide-slate-100">
          {students.map((st) => {
            const isCleared = st.overallScore >= 75;
            return (
              <div key={st.id} className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-base">{st.name}</h4>
                    {isCleared && (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        CLEARED ≥ 75%
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {st.email} • Enrolled on {st.enrolledDate} • {st.daysRemaining} Days remaining
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-600">
                    <span>Mocks: <strong>{st.completedMocks}</strong></span>
                    <span>•</span>
                    <span>Study Time: <strong>{st.totalStudyHours} hrs</strong></span>
                    <span>•</span>
                    <span>Overall: <strong className={isCleared ? "text-emerald-700" : "text-amber-700"}>{st.overallScore.toFixed(1)}%</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {isCleared && (
                    <Link
                      href={`/ato/reports?studentId=${st.id}`}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <FileCheck className="w-4 h-4" />
                      <span>View Sign-Off</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
