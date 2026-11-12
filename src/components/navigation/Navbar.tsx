"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Compass, 
  RotateCw, 
  GraduationCap, 
  Building2, 
  UserCheck, 
  ShieldAlert, 
  ChevronRight,
  BookOpen,
  Sparkles
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const [roleModalOpen, setRoleModalOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-canvas-border bg-canvas-pure/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-900 text-cyan-400 shadow-sm transition-transform group-hover:scale-105">
            <RotateCw className="h-5 w-5 animate-[spin_8s_linear_infinite]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-sans text-lg font-bold tracking-tight text-indigo-900">
                ROTORCRAFT<span className="text-cyan-500 font-extrabold ml-1">ACADEMY</span>
              </span>
              <span className="rounded bg-indigo-900/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-900 font-mono">
                PPL(H)
              </span>
            </div>
            <p className="text-[10px] font-medium tracking-wide text-canvas-muted uppercase">
              SACAA Ground School Specialist
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
          <Link 
            href="/syllabus" 
            className={`transition-colors hover:text-cyan-500 flex items-center gap-1.5 ${pathname === '/syllabus' ? 'text-cyan-600 font-semibold' : ''}`}
          >
            <BookOpen className="w-4 h-4 text-cyan-500" />
            8-Subject Syllabus
          </Link>
          <Link 
            href="/ato-program" 
            className={`transition-colors hover:text-cyan-500 flex items-center gap-1.5 ${pathname === '/ato-program' ? 'text-cyan-600 font-semibold' : ''}`}
          >
            <Building2 className="w-4 h-4 text-cyan-500" />
            Flight School / ATOs
          </Link>
          <Link 
            href="/pricing" 
            className={`transition-colors hover:text-cyan-500 flex items-center gap-1.5 ${pathname === '/pricing' ? 'text-cyan-600 font-semibold' : ''}`}
          >
            Passes & Pricing
          </Link>
        </div>

        {/* Action Controls & Fast Role Access */}
        <div className="flex items-center gap-3">
          <Link
            href="/student/practice"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-50 px-3.5 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
            Try Practice Engine
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-800 transition-all hover:shadow"
          >
            <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Launch Portal</span>
            <ChevronRight className="w-3 h-3 text-cyan-400" />
          </Link>
        </div>
      </div>
    </nav>
  );
}
