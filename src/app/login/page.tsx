"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navigation/Navbar";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { TelemetryManager } from "@/lib/telemetry";
import { QuestionBankManager } from "@/lib/questionBank";
import { NewUserTourManager } from "@/lib/newUserTour";
import { LOGIN_ONLY_PUBLIC_MODE } from "@/lib/siteMode";
import {
  RotateCw,
  ArrowRight,
  Lock,
  Mail,
  Sparkles,
  AlertCircle,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    UserManager.purgeLegacyDemoStorage();
    ProfileManager.clearProfile();
    NewUserTourManager.clearSessionTour();
    UserManager.fetchUsersFromServer();
  }, []);

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPassword = password.trim();

      if (!cleanEmail) {
        setErrorMessage("Please enter your registered aviation email address.");
        setIsLoading(false);
        return;
      }

      if (!cleanPassword) {
        setErrorMessage("Please enter your account password.");
        setIsLoading(false);
        return;
      }

      // Sync latest users from server so accounts created or edited on any device can log in immediately
      const allUsers = await UserManager.fetchUsersFromServer();
      const matchedUser = allUsers.find(
        (u) => u.email.trim().toLowerCase() === cleanEmail
      );

      if (!matchedUser) {
        setErrorMessage(
          "Invalid credentials: No account was found matching this email address. Please check your spelling or contact your ATO / administrator."
        );
        setIsLoading(false);
        return;
      }

      const expectedPassword = matchedUser.password || matchedUser.initialPassword;
      if (!expectedPassword || cleanPassword !== expectedPassword) {
        setErrorMessage("Incorrect password. Please verify your account credentials.");
        setIsLoading(false);
        return;
      }

      if (matchedUser.status === "REVOKED" || matchedUser.status === "SUSPENDED") {
        ProfileManager.setActiveProfile(matchedUser);
        if (matchedUser.role === "ATO_MANAGER") {
          UserManager.setActiveAtoUser(matchedUser.id);
          router.push("/ato/dashboard");
        } else if (matchedUser.role === "ADMIN") {
          UserManager.setActiveAdminUser(matchedUser.id);
          router.push("/admin/dashboard");
        } else {
          router.push("/student/dashboard");
        }
        return;
      }

      ProfileManager.setActiveProfile(matchedUser);

      if (matchedUser.role === "ATO_MANAGER") {
        UserManager.setActiveAtoUser(matchedUser.id);
      } else if (matchedUser.role === "ADMIN") {
        UserManager.setActiveAdminUser(matchedUser.id);
      }

      NewUserTourManager.prepareLoginSession(matchedUser);

      UserManager.updateUser(matchedUser.id, {
        lastLoginAt: new Date().toISOString(),
      });

      // Immediately hydrate universal question bank & user test history before entering portal
      await Promise.allSettled([
        QuestionBankManager.fetchQuestionsFromServer(),
        TelemetryManager.syncWithServer(matchedUser.id),
      ]);

      if (matchedUser.role === "ATO_MANAGER") {
        router.push("/ato/dashboard");
      } else if (matchedUser.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else {
        router.push("/student/dashboard");
      }
    } catch (err) {
      console.error("Login error:", err);
      setErrorMessage("An unexpected error occurred during sign in. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 py-12 flex flex-col justify-center items-center w-full">
        <div className="w-full max-w-md bg-white p-8 rounded-2xl border border-canvas-border shadow-card">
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

          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleFormLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Aviation Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="you@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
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
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-60 text-cyan-400 font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isLoading ? "Signing In..." : "Sign In with Account Credentials"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!LOGIN_ONLY_PUBLIC_MODE && (
              <div className="pt-4 mt-2 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500 mb-2">Don&apos;t have an account yet?</p>
                <Link
                  href="/pricing?checkout=true"
                  className="w-full py-2.5 px-3 rounded-xl border border-cyan-500/40 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                  <span>Sign Up (Student Pass or Flight School Package)</span>
                  <ArrowRight className="w-3.5 h-3.5 text-cyan-600" />
                </Link>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
