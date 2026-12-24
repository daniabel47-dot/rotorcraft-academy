"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Clock,
  Compass,
  Copy,
  Edit3,
  ExternalLink,
  NotebookPen,
  Pin,
  PinOff,
  X,
} from "lucide-react";

export interface ViewingNoteData {
  id: string;
  kind: "CUSTOM" | "OVERVIEW";
  title: string;
  content: string;
  subjectCode: string;
  subjectLabel: string;
  pinned?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface NoteViewerModalProps {
  note: ViewingNoteData | null;
  onClose: () => void;
  onEdit?: () => void;
  onTogglePin?: () => void;
}

function formatFullTimestamp(iso?: string): string {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts) || ts <= 0) return "";
  return new Date(ts).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NoteViewerModal({
  note,
  onClose,
  onEdit,
  onTogglePin,
}: NoteViewerModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!note) return;
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [note, onClose]);

  if (!note) return null;

  const trimmedContent = note.content.trim();
  const wordCount = trimmedContent ? trimmedContent.split(/\s+/).length : 0;
  const charCount = note.content.length;
  const updatedLabel = formatFullTimestamp(note.updatedAt);
  const createdLabel = formatFullTimestamp(note.createdAt);
  const hasSubjectLink =
    Boolean(note.subjectCode) && note.subjectCode.toUpperCase() !== "GENERAL";

  const handleCopy = async () => {
    try {
      const payload = note.kind === "CUSTOM" ? `${note.title}\n\n${note.content}` : note.content;
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-viewer-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[10px] font-bold ${
                  note.kind === "OVERVIEW"
                    ? "bg-cyan-50 dark:bg-cyan-950/70 border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300"
                    : "bg-indigo-50 dark:bg-indigo-950/80 border-indigo-200/70 dark:border-indigo-800 text-indigo-800 dark:text-cyan-300"
                }`}
              >
                {note.kind === "OVERVIEW" ? (
                  <Compass className="w-3 h-3" />
                ) : (
                  <BookOpen className="w-3 h-3" />
                )}
                <span>{note.subjectLabel}</span>
              </span>

              {note.kind === "OVERVIEW" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  <NotebookPen className="w-2.5 h-2.5" />
                  Study Overview
                </span>
              )}

              {note.pinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  <Pin className="w-2.5 h-2.5" />
                  Pinned
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close note viewer"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h2
            id="note-viewer-title"
            className="text-lg sm:text-xl font-black text-indigo-950 dark:text-white leading-snug break-words"
          >
            {note.title}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            {updatedLabel && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>Updated {updatedLabel}</span>
              </span>
            )}
            {createdLabel && createdLabel !== updatedLabel && (
              <span>Created {createdLabel}</span>
            )}
            <span className="font-mono text-[10px] text-slate-400">
              {wordCount} {wordCount === 1 ? "word" : "words"} · {charCount} chars
            </span>
          </div>
        </div>

        {/* Scrollable Full Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 bg-white dark:bg-slate-900">
          <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
            {note.content || "No content yet."}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex-shrink-0 px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-400 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {onTogglePin && (
              <button
                type="button"
                onClick={onTogglePin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                {note.pinned ? (
                  <>
                    <PinOff className="w-3.5 h-3.5 text-amber-500" />
                    <span>Unpin</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-3.5 h-3.5 text-amber-500" />
                    <span>Pin</span>
                  </>
                )}
              </button>
            )}

            {hasSubjectLink && (
              <Link
                href={`/student/subject/${note.subjectCode}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-400 text-xs font-bold text-indigo-900 dark:text-cyan-300 transition-colors"
              >
                <span>Open Overview</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Note</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
