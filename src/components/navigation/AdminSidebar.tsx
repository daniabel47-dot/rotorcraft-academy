"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { KnowledgeBaseManager } from "@/lib/ragKnowledgeStore";
import { QuestionBankManager } from "@/lib/questionBank";
import { UserManager } from "@/lib/userManager";
import { FlaggedQuestionManager } from "@/lib/flaggedQuestions";
import { RAG_KNOWLEDGE_BASE } from "@/lib/data/ragKnowledgeBase";
import { INITIAL_QUESTIONS } from "@/lib/data/initialQuestions";
import { 
  ShieldCheck, 
  Database, 
  Sparkles, 
  BookMarked, 
  Users, 
  Layers, 
  ArrowLeft 
} from "lucide-react";

export function AdminSidebar() {
  const pathname = usePathname();
  const [chunksCount, setChunksCount] = useState(RAG_KNOWLEDGE_BASE.length);
  const [questionsCount, setQuestionsCount] = useState(INITIAL_QUESTIONS.length);
  const [usersCount, setUsersCount] = useState(12);
  const [pendingFlagsCount, setPendingFlagsCount] = useState(0);

  useEffect(() => {
    const syncKnowledge = () => {
      setChunksCount(KnowledgeBaseManager.getAllChunks().length);
    };
    const syncQuestions = () => {
      setQuestionsCount(QuestionBankManager.getAllQuestions({ includeDeactivated: true }).length);
    };
    const syncUsers = () => {
      setUsersCount(UserManager.getAllUsers().length);
    };
    const syncFlags = () => {
      setPendingFlagsCount(FlaggedQuestionManager.getPendingFlags().length);
    };

    syncKnowledge();
    syncQuestions();
    syncUsers();
    syncFlags();

    window.addEventListener("rotorcraft_knowledge_updated", syncKnowledge);
    window.addEventListener("rotorcraft_questions_updated", syncQuestions);
    window.addEventListener("rotorcraft_users_updated", syncUsers);
    window.addEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    return () => {
      window.removeEventListener("rotorcraft_knowledge_updated", syncKnowledge);
      window.removeEventListener("rotorcraft_questions_updated", syncQuestions);
      window.removeEventListener("rotorcraft_users_updated", syncUsers);
      window.removeEventListener("rotorcraft_flagged_questions_updated", syncFlags);
    };
  }, []);

  const navItems = [
    { name: "Admin Dashboard", href: "/admin/dashboard", icon: ShieldCheck },
    { name: "User Management", href: "/admin/users", icon: Users, badge: `${usersCount} Users` },
    { 
      name: "Question Bank (CRUD)", 
      href: "/admin/questions", 
      icon: Database, 
      badge: pendingFlagsCount > 0 ? `${pendingFlagsCount} Flagged` : `${questionsCount} Qs`,
      badgeColor: pendingFlagsCount > 0 ? "bg-amber-500 text-indigo-950 font-bold" : undefined
    },
    { name: "AI Question Generator", href: "/admin/questions/generator", icon: Sparkles, badge: "Draft" },
    { name: "RAG Knowledge Store", href: "/admin/knowledge-base", icon: BookMarked, badge: `${chunksCount} Chunks` },
  ];

  return (
    <aside className="w-64 flex-shrink-0 h-screen max-h-screen bg-indigo-900 text-slate-200 flex flex-col border-r border-indigo-950 select-none overflow-hidden">
      <div className="flex-shrink-0 p-5 border-b border-indigo-800/60">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-800 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
              ROTORCRAFT<span className="text-cyan-400">ADMIN</span>
            </div>
            <div className="text-[10px] text-emerald-400 font-mono tracking-wider">
              SUPER ADMIN CONSOLE
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 min-h-0 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Platform Operations
        </div>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all group ${
                isActive
                  ? "bg-cyan-500 text-indigo-950 font-bold shadow-sm"
                  : "text-slate-300 hover:bg-indigo-800/80 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? "text-indigo-950" : "text-slate-400 group-hover:text-cyan-400"}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                  (item as any).badgeColor
                    ? (item as any).badgeColor
                    : isActive 
                    ? "bg-indigo-950 text-cyan-400" 
                    : "bg-indigo-950 text-slate-300"
                }`}>
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex-shrink-0 mt-auto p-3 border-t border-indigo-800/60 bg-indigo-950/80 space-y-2">
        <ThemeToggle className="w-full justify-center bg-indigo-900 border-indigo-700/80 text-cyan-300" />
        <Link
          href="/student/dashboard"
          className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-xs font-medium text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
          <span>Return to Student App</span>
        </Link>
      </div>
    </aside>
  );
}
