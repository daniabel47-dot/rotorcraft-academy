"use client";

import React, { useState, useEffect } from "react";
import { 
  Bot, 
  X, 
  Send, 
  Sparkles, 
  BookOpen, 
  CheckCircle2, 
  AlertCircle, 
  ShieldAlert, 
  RotateCcw,
  ExternalLink
} from "lucide-react";
import { Question, AiTutorQueryResponse } from "@/types";

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeQuestion?: Question | null;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'tutor';
  text: string;
  citations?: string[];
  refusal?: boolean;
}

export function AiTutorDrawer({ isOpen, onClose, activeQuestion }: AiTutorDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);

  // When active question changes or drawer opens, preload context
  useEffect(() => {
    if (activeQuestion && isOpen) {
      setMessages([
        {
          id: "welcome",
          sender: "tutor",
          text: `Welcome to the Rotorcraft Ground Tutor. I am actively grounded in the FAA Helicopter Flying Handbook (FAA-H-8083-21B), SACAA Syllabi, and official POHs.

Currently focused on Question #${activeQuestion.question_id}:
"${activeQuestion.question_text}"

How can I help clarify this rotary aerodynamic concept?`,
          citations: [activeQuestion.syllabus_reference],
        },
      ]);
    }
  }, [activeQuestion, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = customPrompt || inputText;
    if (!promptToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: promptToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInputText("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: activeQuestion?.question_text,
          subjectCode: activeQuestion?.subject_code,
          subTopicId: activeQuestion?.sub_topic_id,
          userPrompt: promptToSend,
        }),
      });

      const data: AiTutorQueryResponse = await res.json();

      const tutorMsg: ChatMessage = {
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
          text: "Communication error with Ground Knowledge Vector Store. Please verify your connection or consult your flight instructor.",
          refusal: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    "Why is the correct option the only aerodynamically valid answer?",
    "Explain blade flapping vs cyclic feathering.",
    "What are the pilot recovery procedures for this hazard?",
  ];

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs transition-opacity" 
        onClick={onClose} 
      />

      {/* Drawer Container (420px width as specified in PRD 9.5) */}
      <div className="relative z-10 w-[420px] max-w-full bg-canvas-pure shadow-2xl flex flex-col h-full border-l border-canvas-border">
        {/* Header */}
        <div className="p-4 bg-indigo-900 text-white flex items-center justify-between border-b border-indigo-950">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-white">AI Ground Tutor</span>
                <span className="text-[10px] bg-cyan-400/20 text-cyan-300 font-mono px-1.5 py-0.2 rounded border border-cyan-400/30">
                  CLOSED RAG
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-medium">
                FAA-H-8083-21B & SACAA Syllabi Grounded
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-indigo-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Question Context Pill */}
        {activeQuestion && (
          <div className="px-4 py-2.5 bg-slate-100 border-b border-canvas-border text-xs">
            <div className="flex items-center justify-between text-[11px] text-canvas-muted mb-1 font-mono">
              <span className="font-bold text-indigo-900">{activeQuestion.question_id}</span>
              <span className="truncate max-w-[200px]">{activeQuestion.sub_topic_name}</span>
            </div>
            <p className="text-slate-800 line-clamp-2 text-xs font-medium">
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
                className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-indigo-900 text-white rounded-br-none"
                    : msg.refusal
                    ? "bg-amber-50 text-amber-900 border border-amber-200 rounded-bl-none"
                    : "bg-slate-50 text-slate-800 border border-slate-200 rounded-bl-none shadow-xs"
                }`}
              >
                {msg.refusal && (
                  <div className="flex items-center gap-1.5 text-amber-700 font-semibold mb-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Out of Scope / Guardrail Restriction</span>
                  </div>
                )}
                <div className="whitespace-pre-line">{msg.text}</div>

                {/* Citations section */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 text-[10px] space-y-1">
                    <div className="flex items-center gap-1 text-cyan-700 font-semibold uppercase tracking-wider">
                      <BookOpen className="w-3 h-3 text-cyan-600" />
                      <span>Verified Manual Citation</span>
                    </div>
                    {msg.citations.map((c, i) => (
                      <div key={i} className="text-slate-600 font-mono text-[10px] bg-slate-100/70 p-1 rounded">
                        {c}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-canvas-muted p-2 bg-slate-50 rounded-lg border border-slate-200 w-fit">
              <Sparkles className="w-3.5 h-3.5 text-cyan-500 animate-spin" />
              <span>Vectorizing syllabus chunks & verifying citations...</span>
            </div>
          )}
        </div>

        {/* Quick Prompts */}
        <div className="p-2.5 bg-slate-50 border-t border-canvas-border space-y-1.5">
          <div className="text-[10px] font-semibold text-canvas-muted uppercase tracking-wider">
            Rotary Quick Prompts
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(qp)}
                className="text-[11px] text-left px-2 py-1 rounded bg-white hover:bg-cyan-50 hover:text-cyan-800 hover:border-cyan-300 border border-slate-200 text-slate-700 transition-colors"
              >
                {qp}
              </button>
            ))}
          </div>
        </div>

        {/* Prompt Input Form */}
        <div className="p-3 bg-canvas-pure border-t border-canvas-border">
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
              placeholder="Ask about this rotary principle..."
              className="flex-1 rounded-lg border border-canvas-border px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="rounded-lg bg-indigo-900 p-2 text-cyan-400 hover:bg-indigo-800 disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-canvas-muted">
            <span>RAG Grounding Protocol Active</span>
            <span className="font-mono text-cyan-600 font-semibold">Zero Hallucination Mode</span>
          </div>
        </div>
      </div>
    </div>
  );
}
