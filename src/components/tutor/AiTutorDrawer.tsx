"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Bot,
  X,
  Send,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import {
  Question,
  AiTutorQueryResponse,
  GroundedSourceCitation,
  GroundingSupportSpan,
  TutorChatTurn,
} from "@/types";
import { TelemetryManager } from "@/lib/telemetry";
import { ProfileManager } from "@/lib/profileManager";
import { GroundedResponseView } from "@/components/tutor/GroundedResponseView";

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeQuestion?: Question | null;
}

interface ChatMessage {
  id: string;
  sender: "user" | "tutor";
  text: string;
  citations?: string[];
  sourceCitations?: GroundedSourceCitation[];
  groundingSupports?: GroundingSupportSpan[];
  refusal?: boolean;
}

const QUICK_PROMPTS = [
  "Explain the core textbook concept behind this question",
  "What key SACAA exam rule applies here?",
  "Give me a simple memory aid for this topic",
];

export function AiTutorDrawer({ isOpen, onClose, activeQuestion }: AiTutorDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeQuestion && isOpen) {
      setMessages([
        {
          id: "welcome",
          sender: "tutor",
          text: `Welcome to the RAG Ground Tutor. I am focused on your ${activeQuestion.subject_code} (${activeQuestion.subject_name}) SACAA PPL(H) textbook.

Currently focused on Question #${activeQuestion.question_id}:
"${activeQuestion.question_text}"

Ask me to break down this concept or click a quick prompt below — every reply includes clickable textbook citations.`,
          citations: [activeQuestion.syllabus_reference],
        },
      ]);
    }
  }, [activeQuestion, isOpen]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Track active visible time spent in the RAG Ground Tutor drawer under "rag"
  useEffect(() => {
    if (!isOpen) return;
    const win = window as unknown as { __rotorcraftRagDrawerOpen?: boolean };
    win.__rotorcraftRagDrawerOpen = true;
    const uid = ProfileManager.getProfile()?.id;
    let lastTickMs = Date.now();
    let pendingSeconds = 0;

    const flush = (minSeconds = 5) => {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        const deltaSec = Math.floor((now - lastTickMs) / 1000);
        if (deltaSec > 0 && deltaSec <= 120) {
          pendingSeconds += deltaSec;
        }
      }
      lastTickMs = now;
      if (uid && pendingSeconds >= minSeconds) {
        TelemetryManager.recordActivityTime("rag", pendingSeconds, uid);
        pendingSeconds = 0;
      }
    };

    const interval = setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        const deltaSec = Math.floor((now - lastTickMs) / 1000);
        if (deltaSec > 0 && deltaSec <= 120) {
          pendingSeconds += deltaSec;
        }
      }
      lastTickMs = now;
      if (uid && pendingSeconds >= 20) {
        TelemetryManager.recordActivityTime("rag", pendingSeconds, uid);
        pendingSeconds = 0;
      }
    }, 10_000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush(5);
      } else {
        lastTickMs = Date.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      win.__rotorcraftRagDrawerOpen = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      flush(5);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = (customPrompt ?? inputText).trim();
    if (!promptToSend || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: promptToSend,
    };

    const history: TutorChatTurn[] = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "tutor",
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInputText("");
    setLoading(true);

    try {
      const p = ProfileManager.getProfile();
      if (p?.id) TelemetryManager.recordBotInteraction(p.id);
    } catch {
      // safe fallback
    }

    try {
      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: activeQuestion?.question_text,
          subjectCode: activeQuestion?.subject_code,
          subTopicId: activeQuestion?.sub_topic_id,
          userPrompt: promptToSend,
          conversationHistory: history,
        }),
      });

      const data: AiTutorQueryResponse = await res.json();

      const tutorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "tutor",
        text: data.answer,
        citations: data.citations,
        sourceCitations: data.source_citations,
        groundingSupports: data.grounding_supports,
        refusal: data.refusal,
      };

      setMessages((prev) => [...prev, tutorMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "tutor",
          text: "Communication error with the SACAA Textbook Knowledge Store. Please verify your connection or consult your flight instructor.",
          refusal: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Container */}
      <div className="relative z-10 w-[440px] max-w-full bg-canvas-pure dark:bg-slate-900 shadow-2xl flex flex-col h-full border-l border-canvas-border dark:border-slate-800">
        {/* Header */}
        <div className="p-4 bg-indigo-900 text-white flex items-center justify-between border-b border-indigo-950">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-white">RAG Ground Tutor</span>
                <span className="text-[10px] bg-cyan-400/20 text-cyan-300 font-mono px-1.5 py-0.2 rounded border border-cyan-400/30">
                  {activeQuestion?.subject_code || "CLOSED RAG"}
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-medium">
                SACAA PPL(H) Approved Textbooks • Cited Mode
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-indigo-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Question Context Pill */}
        {activeQuestion && (
          <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 border-b border-canvas-border dark:border-slate-700 text-xs">
            <div className="flex items-center justify-between text-[11px] text-canvas-muted mb-1 font-mono">
              <span className="font-bold text-indigo-900 dark:text-cyan-300">
                {activeQuestion.question_id} • {activeQuestion.subject_code}
              </span>
              <span className="truncate max-w-[180px]">{activeQuestion.sub_topic_name}</span>
            </div>
            <p className="text-slate-800 dark:text-slate-200 line-clamp-2 text-xs font-medium">
              {activeQuestion.question_text}
            </p>
          </div>
        )}

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-indigo-900 text-white rounded-br-none"
                    : msg.refusal
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-700 rounded-bl-none"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-none shadow-xs"
                }`}
              >
                {msg.refusal && (
                  <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-semibold mb-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Out of Scope / Guardrail Restriction</span>
                  </div>
                )}

                {msg.sender === "tutor" ? (
                  <GroundedResponseView
                    text={msg.text}
                    citations={msg.citations}
                    sourceCitations={msg.sourceCitations}
                    groundingSupports={msg.groundingSupports}
                    compact
                  />
                ) : (
                  <div className="whitespace-pre-line">{msg.text}</div>
                )}
              </div>
            </div>
          ))}

          {/* Quick prompts before first user question */}
          {messages.length === 1 && !loading && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="text-left text-[11px] font-medium px-2.5 py-1.5 rounded-lg border border-cyan-200 dark:border-cyan-800 bg-cyan-50/60 dark:bg-cyan-950/40 text-indigo-900 dark:text-cyan-200 hover:bg-cyan-100/80 dark:hover:bg-cyan-900/60 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-canvas-muted p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 w-fit">
              <Sparkles className="w-3.5 h-3.5 text-cyan-500 animate-spin" />
              <span>Searching {activeQuestion?.subject_code || "SACAA"} textbook & verifying citations...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Prompt Input Form */}
        <div className="p-3 bg-canvas-pure dark:bg-slate-900 border-t border-canvas-border dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about this SACAA topic..."
              className="flex-1 rounded-lg border border-canvas-border dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="rounded-lg bg-indigo-900 p-2 text-cyan-400 hover:bg-indigo-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-canvas-muted">
            <span>Textbook-Only Grounding Active</span>
            <span className="font-mono text-cyan-600 dark:text-cyan-400 font-semibold">
              Zero Hallucination Mode
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
