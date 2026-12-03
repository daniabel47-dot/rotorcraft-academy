"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignUpModal } from "@/components/auth/SignUpModal";
import { LOGIN_ONLY_PUBLIC_MODE } from "@/lib/siteMode";
import { 
  Compass, 
  RotateCw, 
  GraduationCap, 
  Building2, 
  UserCheck, 
  ShieldAlert, 
  ChevronRight,
  BookOpen,
  Sparkles,
  Menu,
  X
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSignUpModalOpen, setIsSignUpModalOpen] = useState(false);

  useEffect(() => {
    if (LOGIN_ONLY_PUBLIC_MODE) return;
    const handleGlobalOpen = () => setIsSignUpModalOpen(true);
    window.addEventListener("rotorcraft_open_signup_modal", handleGlobalOpen);
    return () => window.removeEventListener("rotorcraft_open_signup_modal", handleGlobalOpen);
  }, []);

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-canvas-border bg-canvas-pure/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 py-3">
        {/* Brand */}
        <Link href={LOGIN_ONLY_PUBLIC_MODE ? "/login" : "/"} className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-900 text-cyan-400 shadow-sm transition-transform group-hover:scale-105">
            <RotateCw className="h-5 w-5 animate-[spin_8s_linear_infinite]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-sans text-sm sm:text-lg font-bold tracking-tight text-indigo-900 truncate">
                ROTORCRAFT<span className="text-cyan-500 font-extrabold ml-1">ACADEMY</span>
              </span>
              <span className="hidden xs:inline-block sm:inline-block rounded bg-indigo-900/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-900 font-mono flex-shrink-0">
                PPL(H)
              </span>
            </div>
            <p className="text-[9px] sm:text-[10px] font-medium tracking-wide text-canvas-muted uppercase truncate">
              SACAA Ground School Specialist
            </p>
          </div>
        </Link>

        {!LOGIN_ONLY_PUBLIC_MODE && (
          <>
            {/* Desktop Navigation Links */}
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

            {/* Action Controls */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsSignUpModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-50 dark:bg-cyan-950/60 px-3.5 py-1.5 text-xs font-bold text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 transition-colors shadow-xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                <span>Sign Up</span>
              </button>

              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-indigo-900 px-3 sm:px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-850 transition-all hover:shadow"
              >
                <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Sign In</span>
                <ChevronRight className="w-3 h-3 text-cyan-400 hidden sm:inline" />
              </Link>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Toggle Navigation Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Mobile Navigation Dropdown */}
      {!LOGIN_ONLY_PUBLIC_MODE && mobileMenuOpen && (
        <div className="md:hidden border-t border-canvas-border bg-white px-4 py-4 space-y-3 shadow-lg">
          <Link
            href="/syllabus"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
              pathname === '/syllabus' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4 text-cyan-500" />
            <span>8-Subject Syllabus</span>
          </Link>

          <Link
            href="/ato-program"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
              pathname === '/ato-program' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-4 h-4 text-cyan-500" />
            <span>Flight School / ATOs</span>
          </Link>

          <Link
            href="/pricing"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
              pathname === '/pricing' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-4 h-4 text-cyan-500" />
            <span>Passes & Pricing</span>
          </Link>

          <div className="pt-2 border-t border-slate-100 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsSignUpModalOpen(true);
              }}
              className="flex-1 text-center py-2 px-3 rounded-lg bg-cyan-50 border border-cyan-200 text-xs font-bold text-cyan-800 cursor-pointer"
            >
              Sign Up
            </button>
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 text-center py-2 px-3 rounded-lg bg-indigo-900 text-xs font-bold text-white"
            >
              Sign In
            </Link>
          </div>
        </div>
      )}

      {/* Global Sign Up Modal */}
      {!LOGIN_ONLY_PUBLIC_MODE && (
        <SignUpModal 
          isOpen={isSignUpModalOpen} 
          onClose={() => setIsSignUpModalOpen(false)} 
        />
      )}
    </nav>
  );
}
