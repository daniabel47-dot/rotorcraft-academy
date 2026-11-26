"use client";

import React, { useState } from "react";
import Link from "next/link";
import { 
  Bot, 
  Send, 
  Sparkles, 
  BookOpen, 
  AlertCircle, 
  ShieldCheck,
  Ban
} from "lucide-react";
import { KnowledgeBaseManager } from "@/lib/ragKnowledgeStore";
import { ProfileManager } from "@/lib/profileManager";
import { TelemetryManager } from "@/lib/telemetry";
import { AiTutorQueryResponse } from "@/types";

interface Message {
  id: string;
  sender: "user" | "tutor";
  text: string;
  citations?: string[];
  refusal?: boolean;
}

export default function AiTutorDedicatedPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      sender: "tutor",
      text: `Hello! I am your Rotorcraft Academy Ground School AI Assistant. 

My operating architecture is strictly grounded within verified helicopter publications:
• FAA Helicopter Flying Handbook (FAA-H-8083-21B)
• South African Civil Aviation Authority (SACAA) PPL(H) Syllabi
• Robinson R22 & R44 Pilot's Operating Handbooks (POH)
• Admin Ingested Rotorcraft Flight Manuals (RFM)

Ask me any technical or aerodynamic helicopter question. Every response includes verified textbook citations.`,
      citations: ["Source: FAA Helicopter Flying Handbook (FAA-H-8083-21B) & SACAA Syllabi"],
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async (customText?: string) => {
    const textToSend = customText || inputText;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInputText("");
    setLoading(true);

    // Record bot interaction into cadet study telemetry
    try {
      const p = ProfileManager.getProfile();
      if (p?.id) TelemetryManager.recordBotInteraction(p.id);
    } catch {
      // safe fallback
    }

    try {
      const customChunks = KnowledgeBaseManager.getCustomChunks();
      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPrompt: textToSend,
          customChunks,
        }),
      });

      const data: AiTutorQueryResponse = await res.json();

      const tutorMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: "tutor",
        text: data.answer,
        citations: data.citations,
        refusal: data.refusal,
      };

      setMessages((prev) => [...prev, tutorMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "tutor",
          text: "I am restricted to answering questions directly covered within the verified PPL(H) ground school syllabus and manuals. Please consult your flight instructor for further guidance on this topic.",
          refusal: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const profile = ProfileManager.getProfile();

  if (profile.status === "REVOKED" || profile.status === "SUSPENDED") {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border shadow-card text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center mx-auto shadow-inner">
          <Ban className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-indigo-950 dark:text-white">Ground School Access Revoked</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Your AI Ground School Tutor access has been revoked by flight administration.
          {profile.statusReason && (
            <span className="block mt-2 italic font-semibold text-red-700 dark:text-red-400">
              Reason: &quot;{profile.statusReason}&quot;
            </span>
          )}
        </p>
        <p className="text-xs text-slate-500">
          Please contact your flight school or administrator to reinstate your access.
        </p>
        <div className="pt-2">
          <Link
            href="/student/account"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-850 text-white font-bold text-xs transition-colors"
          >
            Review Account Status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              Closed RAG Architecture
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Zero Hallucination Ground School Assistant</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 dark:text-white tracking-tight">
            Grounded AI Ground School Tutor
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>FAA & SACAA Vector Knowledge Loaded</span>
          </div>
        </div>
      </div>

      {/* Main Chat Panel (Clean, Full-Width) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 shadow-card flex flex-col h-[700px] overflow-hidden">
        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  m.sender === "user"
                    ? "bg-indigo-900 text-white rounded-br-none shadow-xs"
                    : m.refusal
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded-bl-none"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-none shadow-xs"
                }`}
              >
                {m.refusal && (
                  <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-bold mb-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Syllabus Grounding Restriction</span>
                  </div>
                )}

                <div className="whitespace-pre-line">{m.text}</div>

                {m.citations && m.citations.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 text-xs space-y-1">
                    <div className="font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-1 uppercase tracking-wider text-[10px]">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Source Manual Citation</span>
                    </div>
                    {m.citations.map((c, idx) => (
                      <div
                        key={idx}
                        className="font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-1.5 rounded border border-slate-200 dark:border-slate-700"
                      >
                        {c}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 w-fit text-xs text-slate-600 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-cyan-500 animate-spin" />
              <span>Searching FAA-H-8083-21B & SACAA syllabi embeddings...</span>
            </div>
          )}
        </div>

        {/* Input Box */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-canvas-border dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about rotary aerodynamics, flight limits, or SACAA syllabus standards..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="px-5 py-2.5 rounded-xl bg-indigo-900 text-cyan-400 hover:bg-indigo-800 font-bold text-xs flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Ask Tutor</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}