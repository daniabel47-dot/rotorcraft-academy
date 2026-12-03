"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignUpModal } from "@/components/auth/SignUpModal";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LOGIN_ONLY_PUBLIC_MODE } from "@/lib/siteMode";
import {
  Building2,
  BookOpen,
  ChevronRight,
  Menu,
  Sparkles,
  UserCheck,
  X,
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

  const navLinkClass = (href: string) =>
    `flex items-center gap-1.5 transition-colors hover:text-cyan-600 ${
      pathname === href ? "font-semibold text-cyan-600" : "text-slate-700"
    }`;

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-canvas-border bg-canvas-pure/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
        <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
          <BrandLogo size="md" surface="light" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-sans text-sm font-bold tracking-tight text-indigo-900 sm:text-lg">
                ROTORCRAFT<span className="ml-1 font-extrabold text-cyan-500">ACADEMY</span>
              </span>
              <span className="hidden flex-shrink-0 rounded bg-indigo-900/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-900 xs:inline-block sm:inline-block">
                PPL(H)
              </span>
            </div>
            <p className="truncate text-[9px] font-medium uppercase tracking-wide text-canvas-muted sm:text-[10px]">
              SACAA Ground School Specialist
            </p>
          </div>
        </Link>

        {/* Public navigation stays visible; only the sign-up control is mode-gated. */}
        <div className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link href="/syllabus" className={navLinkClass("/syllabus")}>
            <BookOpen className="h-4 w-4 text-cyan-500" />
            8-Subject Syllabus
          </Link>
          <Link href="/ato-program" className={navLinkClass("/ato-program")}>
            <Building2 className="h-4 w-4 text-cyan-500" />
            Flight School / ATOs
          </Link>
          <Link href="/pricing" className={navLinkClass("/pricing")}>
            Passes &amp; Pricing
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {!LOGIN_ONLY_PUBLIC_MODE && (
            <button
              type="button"
              onClick={() => setIsSignUpModalOpen(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-50 px-3.5 py-1.5 text-xs font-bold text-cyan-800 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-600" />
              <span>Sign Up</span>
            </button>
          )}

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-900 px-3 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-indigo-800 sm:gap-2 sm:px-4"
          >
            <UserCheck className="h-3.5 w-3.5 text-cyan-400" />
            <span>Sign In</span>
            <ChevronRight className="hidden h-3 w-3 text-cyan-400 sm:inline" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-lg p-2 text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="space-y-3 border-t border-canvas-border bg-white px-4 py-4 shadow-lg md:hidden">
          <Link
            href="/syllabus"
            onClick={() => setMobileMenuOpen(false)}
            className={`${navLinkClass("/syllabus")} rounded-lg px-3 py-2 text-sm`}
          >
            <BookOpen className="h-4 w-4 text-cyan-500" />
            <span>8-Subject Syllabus</span>
          </Link>
          <Link
            href="/ato-program"
            onClick={() => setMobileMenuOpen(false)}
            className={`${navLinkClass("/ato-program")} rounded-lg px-3 py-2 text-sm`}
          >
            <Building2 className="h-4 w-4 text-cyan-500" />
            <span>Flight School / ATOs</span>
          </Link>
          <Link
            href="/pricing"
            onClick={() => setMobileMenuOpen(false)}
            className={`${navLinkClass("/pricing")} rounded-lg px-3 py-2 text-sm`}
          >
            <Sparkles className="h-4 w-4 text-cyan-500" />
            <span>Passes &amp; Pricing</span>
          </Link>
          <div className="flex gap-2 border-t border-slate-100 pt-2">
            {!LOGIN_ONLY_PUBLIC_MODE && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsSignUpModalOpen(true);
                }}
                className="flex-1 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-center text-xs font-bold text-cyan-800"
              >
                Sign Up
              </button>
            )}
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 rounded-lg bg-indigo-900 px-3 py-2 text-center text-xs font-bold text-white"
            >
              Sign In
            </Link>
          </div>
        </div>
      )}

      {!LOGIN_ONLY_PUBLIC_MODE && (
        <SignUpModal
          isOpen={isSignUpModalOpen}
          onClose={() => setIsSignUpModalOpen(false)}
        />
      )}
    </nav>
  );
}
