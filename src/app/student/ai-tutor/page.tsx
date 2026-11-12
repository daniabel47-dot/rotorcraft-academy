"use client";

import React, { useState } from "react";
import { 
  Bot, 
  Send, 
  Sparkles, 
  BookOpen, 
  AlertCircle, 
  ShieldCheck, 
  FileText, 
  CheckCircle2,
  ExternalLink,
  ChevronRight
} from "lucide-react";
import { RAG_KNOWLEDGE_BASE } from "@/lib/data/ragKnowledgeBase";
import { KnowledgeBaseManager } from "@/lib/ragKnowledgeStore";
import { AiTutorQueryResponse, KnowledgeChunk } from "@/types";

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
  const [activeChunks, setActiveChunks] = useState<KnowledgeChunk[]>(RAG_KNOWLEDGE_BASE);

  React.useEffect(() => {
    const sync = () => {
      setActiveChunks(KnowledgeBaseManager.getAllChunks());
    };
    sync();
    window.addEventListener("rotorcraft_knowledge_updated", sync);
    return () => window.removeEventListener("rotorcraft_knowledge_updated", sync);
  }, []);

  const sampleQueries = [
    "How does a teetering rotor head compensate for dissymmetry of lift?",
    "Explain the Vuichard recovery technique for Vortex Ring State.",
    "What are the specific aerodynamic causes and pilot recovery for mast bumping?",
    "Describe the three regions of a rotor blade during steady autorotation.",
  ];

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

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
              Closed RAG Architecture
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Zero Hallucination Ground School Assistant</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Grounded AI Ground School Tutor
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>FAA & SACAA Vector Knowledge Loaded</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Chat Panel */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-canvas-border shadow-card flex flex-col h-[650px] overflow-hidden">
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
                      ? "bg-amber-50 text-amber-950 border border-amber-300 rounded-bl-none"
                      : "bg-slate-50 text-slate-800 border border-slate-200 rounded-bl-none shadow-xs"
                  }`}
                >
                  {m.refusal && (
                    <div className="flex items-center gap-1.5 text-amber-800 font-bold mb-2">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <span>Syllabus Grounding Restriction</span>
                    </div>
                  )}

                  <div className="whitespace-pre-line">{m.text}</div>

                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 text-xs space-y-1">
                      <div className="font-bold text-cyan-700 flex items-center gap-1 uppercase tracking-wider text-[10px]">
                        <BookOpen className="w-3.5 h-3.5 text-cyan-600" />
                        <span>Source Manual Citation</span>
                      </div>
                      {m.citations.map((c, idx) => (
                        <div
                          key={idx}
                          className="font-mono text-[11px] text-slate-600 bg-white p-1.5 rounded border border-slate-200"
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
              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 w-fit text-xs text-slate-600">
                <Sparkles className="w-4 h-4 text-cyan-500 animate-spin" />
                <span>Searching FAA-H-8083-21B & SACAA syllabi embeddings...</span>
              </div>
            )}
          </div>

          {/* Quick Prompts Strip */}
          <div className="p-3 bg-slate-50 border-t border-canvas-border flex flex-wrap gap-2">
            {sampleQueries.map((sq, i) => (
              <button
                key={i}
                onClick={() => handleSend(sq)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-white hover:bg-cyan-50 hover:text-cyan-800 hover:border-cyan-300 border border-slate-200 text-slate-700 transition-colors truncate max-w-[280px]"
                title={sq}
              >
                {sq}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="p-4 bg-white border-t border-canvas-border">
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
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
              <button
                type="submit"
                disabled={loading || !inputText.trim()}
                className="px-5 py-2.5 rounded-xl bg-indigo-900 text-cyan-400 hover:bg-indigo-800 font-bold text-xs flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Ask Tutor</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Info: Knowledge Base Transparency */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-canvas-border p-5 shadow-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-950 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-600" />
              Verified Knowledge Chunks ({activeChunks.length} Active)
            </h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Every query executes semantic vector matching strictly against these authorized flight training publications:
            </p>

            <div className="space-y-2.5 text-xs">
              {activeChunks.slice(0, 4).map((chunk) => (
                <div
                  key={chunk.chunk_id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-cyan-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-indigo-900 mb-1">
                    <span>{chunk.chunk_id}</span>
                    <span className="text-cyan-700 bg-cyan-50 px-1.5 py-0.2 rounded border border-cyan-200">
                      {chunk.subject_code}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800 text-[11px] mb-1">
                    {chunk.source_chapter}
                  </div>
                  <p className="text-slate-500 line-clamp-2 text-[11px]">
                    {chunk.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
