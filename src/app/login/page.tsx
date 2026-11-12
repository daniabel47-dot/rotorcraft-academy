"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navigation/Navbar";
import { 
  RotateCw, 
  UserCheck, 
  Building2, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  Mail,
  Sparkles
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRoleLaunch = (destination: string) => {
    router.push(destination);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 py-12 flex flex-col justify-center items-center w-full">
        <div className="w-full max-w-md bg-white p-8 rounded-2xl border border-canvas-border shadow-card mb-8">
          <div className="text-center mb-6">
            <div className="h-12 w-12 rounded-xl bg-indigo-900 text-cyan-400 flex items-center justify-center mx-auto mb-3 shadow-sm">
              <RotateCw className="h-6 w-6 animate-[spin_8s_linear_infinite]" />
            </div>
            <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
              Sign In to Rotorcraft Academy
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              SACAA PPL(H) Ground School Preparation Gateway
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push("/student/dashboard");
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Aviation Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@rotorcraft.co.za"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-2"
            >
              <span>Sign In to Student Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Quick Testing Role Switcher Box */}
        <div className="w-full max-w-md bg-indigo-900 text-white p-6 rounded-2xl border border-indigo-950 shadow-md">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4" />
            <span>Interactive Demo Role Switcher</span>
          </div>
          <p className="text-xs text-slate-300 mb-4 leading-relaxed">
            Jump directly into any of the 3 system roles to explore role-based permissions and test engines:
          </p>

          <div className="space-y-2">
            <button
              onClick={() => handleRoleLaunch("/student/dashboard")}
              className="w-full p-3 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-left border border-indigo-700 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-bold text-xs">
                  S
                </div>
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-cyan-300">
                    Direct Student Persona
                  </div>
                  <div className="text-[10px] text-slate-300">
                    C. van der Merwe (Active 180-Day Pass)
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-400" />
            </button>

            <button
              onClick={() => handleRoleLaunch("/ato/dashboard")}
              className="w-full p-3 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-left border border-indigo-700 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-700 text-cyan-400 flex items-center justify-center font-bold text-xs">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-cyan-300">
                    ATO Flight School Manager
                  </div>
                  <div className="text-[10px] text-slate-300">
                    CFI Mark Thorne (Pretoria Heli ATO 0184)
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-400" />
            </button>

            <button
              onClick={() => handleRoleLaunch("/admin/dashboard")}
              className="w-full p-3 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-left border border-indigo-700 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-cyan-300">
                    Super Admin Console
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Question CRUD, RAG Vector Knowledge Base
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-400" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
