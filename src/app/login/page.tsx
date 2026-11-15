"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navigation/Navbar";
import { UserManager } from "@/lib/userManager";
import { ProfileManager } from "@/lib/profileManager";
import { 
  RotateCw, 
  Building2, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  Mail,
  Sparkles,
  AlertCircle
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    UserManager.fetchUsersFromServer();
  }, []);

  const handleRoleLaunch = async (destination: string, userId?: string) => {
    if (userId) {
      await UserManager.fetchUsersFromServer();
      const user = UserManager.getUserById(userId);
      if (user) {
        ProfileManager.saveProfile(user);
        await ProfileManager.fetchProfileFromServer(user.id);
      }
    }
    router.push(destination);
  };

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        setErrorMessage("Please enter your registered aviation email address.");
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
          "Invalid aviation email address or password. No account was found matching these credentials. Please check your spelling or register for a ground school pass."
        );
        setIsLoading(false);
        return;
      }

      // Password validation (if password or initialPassword exists on record)
      const expectedPassword = matchedUser.password || matchedUser.initialPassword;
      if (expectedPassword && password && expectedPassword !== password) {
        setErrorMessage("Incorrect password. Please verify the credentials provided in your onboarding email.");
        setIsLoading(false);
        return;
      }

      // Set active profile to the specific logged-in user and pull their saved profile from server
      ProfileManager.saveProfile(matchedUser);
      await ProfileManager.fetchProfileFromServer(matchedUser.id);

      // Update last login timestamp in directory
      UserManager.updateUser(matchedUser.id, {
        lastLoginAt: new Date().toISOString(),
      });

      // Navigate to appropriate platform destination based on user's role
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
                  placeholder="student@rotorcraft.co.za"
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
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sign In with Account Credentials</span>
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
              onClick={() => handleRoleLaunch("/student/dashboard", "usr_student_01")}
              className="w-full p-3 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-left border border-indigo-700 flex items-center justify-between transition-colors group cursor-pointer"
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
              onClick={() => handleRoleLaunch("/ato/dashboard", "usr_ato_01")}
              className="w-full p-3 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-left border border-indigo-700 flex items-center justify-between transition-colors group cursor-pointer"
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
              onClick={() => handleRoleLaunch("/admin/dashboard", "usr_admin_01")}
              className="w-full p-3 rounded-xl bg-indigo-800/80 hover:bg-indigo-700 text-left border border-indigo-700 flex items-center justify-between transition-colors group cursor-pointer"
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