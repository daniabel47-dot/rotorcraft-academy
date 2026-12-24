"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SubjectCode } from "@/types";
import { SubjectOverviewProgress } from "@/lib/data/subjectOverviews";
import {
  StudentNote,
  StudentNotesManager,
  STUDY_NOTES_UPDATED_EVENT,
} from "@/lib/studentNotes";
import { NoteViewerModal, ViewingNoteData } from "@/components/student/NoteViewerModal";
import {
  Check,
  Edit3,
  ExternalLink,
  NotebookPen,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";

interface SubjectNotesSharedProps {
  userId?: string;
  subjectCode: SubjectCode;
  displayTitle: string;
}

function formatNoteTime(iso?: string): string {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function deriveNoteTitle(titleInput: string, contentInput: string, displayTitle: string): string {
  const trimmedTitle = titleInput.trim();
  if (trimmedTitle) return trimmedTitle;
  const firstLine = contentInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(Boolean);
  if (firstLine) {
    return firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;
  }
  return `${displayTitle} Note`;
}

export function useSubjectNotesCount(userId: string | undefined, subjectCode: SubjectCode): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => {
      const code = String(subjectCode).toUpperCase();
      const custom = StudentNotesManager.getCustomNotes(userId).filter(
        (n) => String(n.subjectCode).toUpperCase() === code
      ).length;
      const legacy = SubjectOverviewProgress.getNotes(userId, subjectCode).trim().length > 0 ? 1 : 0;
      setCount(custom + legacy);
    };

    sync();
    window.addEventListener(STUDY_NOTES_UPDATED_EVENT, sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    return () => {
      window.removeEventListener(STUDY_NOTES_UPDATED_EVENT, sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
    };
  }, [userId, subjectCode]);

  return count;
}

function SubjectNotesBody({
  userId,
  subjectCode,
  displayTitle,
  compact = false,
  autoFocusInput = false,
}: SubjectNotesSharedProps & { compact?: boolean; autoFocusInput?: boolean }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [justSaved, setJustSaved] = useState(false);

  const [subjectNotes, setSubjectNotes] = useState<StudentNote[]>([]);
  const [legacyScratchpad, setLegacyScratchpad] = useState("");

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [viewingNote, setViewingNote] = useState<ViewingNoteData | null>(null);

  const loadNotes = useCallback(() => {
    const code = String(subjectCode).toUpperCase();
    const list = StudentNotesManager.getCustomNotes(userId).filter(
      (n) => String(n.subjectCode).toUpperCase() === code
    );
    setSubjectNotes(list);
    setLegacyScratchpad(SubjectOverviewProgress.getNotes(userId, subjectCode));
  }, [userId, subjectCode]);

  useEffect(() => {
    loadNotes();
    window.addEventListener(STUDY_NOTES_UPDATED_EVENT, loadNotes);
    window.addEventListener("rotorcraft_profile_updated", loadNotes);
    return () => {
      window.removeEventListener(STUDY_NOTES_UPDATED_EVENT, loadNotes);
      window.removeEventListener("rotorcraft_profile_updated", loadNotes);
    };
  }, [loadNotes]);

  // Reset draft when switching subjects
  useEffect(() => {
    setTitle("");
    setContent("");
    setEditingNoteId(null);
    setConfirmDeleteId(null);
  }, [subjectCode]);

  const handleSubmitNote = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    StudentNotesManager.createNote(userId, {
      title: deriveNoteTitle(title, content, displayTitle),
      content: content.trim(),
      subjectCode,
      pinned: false,
    });

    setTitle("");
    setContent("");
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
    loadNotes();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmitNote();
    }
  };

  const startEdit = (note: StudentNote) => {
    setEditingNoteId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setConfirmDeleteId(null);
  };

  const saveEdit = (noteId: string) => {
    StudentNotesManager.updateNote(userId, noteId, {
      title: editTitle.trim() || `${displayTitle} Note`,
      content: editContent,
    });
    setEditingNoteId(null);
    loadNotes();
  };

  const handleDelete = (noteId: string) => {
    StudentNotesManager.deleteNote(userId, noteId);
    setConfirmDeleteId(null);
    loadNotes();
  };

  const handleClearLegacy = () => {
    StudentNotesManager.saveOverviewNote(userId, subjectCode, "");
    setConfirmDeleteId(null);
    loadNotes();
  };

  const visibleNotes = compact ? subjectNotes.slice(0, 3) : subjectNotes;

  return (
    <div className="space-y-3.5">
      {/* Multi-Note Composer: Submit and start fresh */}
      <form onSubmit={handleSubmitNote} className="space-y-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title (optional)..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder:font-normal focus:outline-none focus:border-cyan-500 transition-colors"
        />
        <textarea
          rows={compact ? 3 : 4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocusInput}
          placeholder={`Write a note on ${displayTitle} (mnemonics, formulas, questions)...`}
          className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 resize-y leading-relaxed"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-400">
            {justSaved ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                <Check className="w-3 h-3" />
                Note saved! Ready for a new one.
              </span>
            ) : (
              "Ctrl+Enter to save & start fresh"
            )}
          </span>
          <button
            type="submit"
            disabled={!title.trim() && !content.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed text-indigo-950 font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <Send className="w-3 h-3" />
            <span>Save Note</span>
          </button>
        </div>
      </form>

      {/* Saved Notes List for this Subject */}
      {(visibleNotes.length > 0 || legacyScratchpad.trim().length > 0) && (
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Saved on {displayTitle} ({subjectNotes.length + (legacyScratchpad.trim() ? 1 : 0)})
            </span>
            {compact && subjectNotes.length > 3 && (
              <Link
                href={`/student/notes?subject=${subjectCode}`}
                className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                +{subjectNotes.length - 3} more
              </Link>
            )}
          </div>

          <div className={`space-y-2 ${compact ? "max-h-56 overflow-y-auto pr-0.5" : ""}`}>
            {visibleNotes.map((note) => {
              const isEditing = editingNoteId === note.id;
              const isConfirming = confirmDeleteId === note.id;

              if (isEditing) {
                return (
                  <div
                    key={note.id}
                    className="p-3 rounded-xl border border-cyan-400 bg-cyan-50/40 dark:bg-cyan-950/30 space-y-2"
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 resize-y"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(note.id)}
                        className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-[11px] font-bold cursor-pointer"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                );
              }

              const openViewer = () =>
                setViewingNote({
                  id: note.id,
                  kind: "CUSTOM",
                  title: note.title,
                  content: note.content,
                  subjectCode: note.subjectCode,
                  subjectLabel: displayTitle,
                  pinned: Boolean(note.pinned),
                  createdAt: note.createdAt,
                  updatedAt: note.updatedAt,
                });

              return (
                <div
                  key={note.id}
                  onClick={openViewer}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openViewer();
                    }
                  }}
                  className="group p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-cyan-400/70 hover:bg-white dark:hover:bg-slate-900 space-y-1.5 transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-indigo-950 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-300 leading-snug break-words transition-colors">
                      {note.title}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
                      {formatNoteTime(note.updatedAt)}
                    </span>
                  </div>
                  {note.content && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed line-clamp-4 break-words">
                      {note.content}
                    </p>
                  )}
                  <div
                    className="flex items-center justify-end gap-1 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDelete(note.id)}
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(note)}
                          title="Edit note"
                          className="p-1 rounded-md text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(note.id)}
                          title="Delete note"
                          className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Preserve any legacy single scratchpad note */}
            {legacyScratchpad.trim().length > 0 && (
              <div
                onClick={() =>
                  setViewingNote({
                    id: `overview_${subjectCode}`,
                    kind: "OVERVIEW",
                    title: `${displayTitle} — Saved Scratchpad Note`,
                    content: legacyScratchpad,
                    subjectCode,
                    subjectLabel: displayTitle,
                  })
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setViewingNote({
                      id: `overview_${subjectCode}`,
                      kind: "OVERVIEW",
                      title: `${displayTitle} — Saved Scratchpad Note`,
                      content: legacyScratchpad,
                      subjectCode,
                      subjectLabel: displayTitle,
                    });
                  }
                }}
                className="p-3 rounded-xl border border-cyan-200/70 dark:border-cyan-900/70 bg-cyan-50/40 dark:bg-cyan-950/20 hover:border-cyan-400 space-y-1.5 transition-all cursor-pointer"
              >
                <div
                  className="flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
                    Saved Scratchpad Note
                  </span>
                  {confirmDeleteId === "legacy" ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleClearLegacy}
                        className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId("legacy")}
                      title="Clear legacy scratchpad note"
                      className="p-1 rounded-md text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed line-clamp-4 break-words">
                  {legacyScratchpad}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <NoteViewerModal
        note={viewingNote}
        onClose={() => setViewingNote(null)}
        onEdit={
          viewingNote?.kind === "CUSTOM"
            ? () => {
                const match = subjectNotes.find((n) => n.id === viewingNote.id);
                setViewingNote(null);
                if (match) startEdit(match);
              }
            : undefined
        }
        onTogglePin={
          viewingNote?.kind === "CUSTOM"
            ? () => {
                const updated = StudentNotesManager.togglePin(userId, viewingNote.id);
                loadNotes();
                if (updated) {
                  setViewingNote((prev) =>
                    prev ? { ...prev, pinned: Boolean(updated.pinned), updatedAt: updated.updatedAt } : prev
                  );
                }
              }
            : undefined
        }
      />
    </div>
  );
}

export function SubjectNotesCard({
  userId,
  subjectCode,
  displayTitle,
  onOpenDrawer,
}: SubjectNotesSharedProps & { onOpenDrawer: () => void }) {
  const count = useSubjectNotesCount(userId, subjectCode);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-5 shadow-card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950 dark:text-white flex items-center gap-1.5">
          <NotebookPen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span>Study Notes</span>
          {count > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-mono text-[10px] font-bold">
              {count}
            </span>
          )}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 cursor-pointer"
          >
            Expand
          </button>
          <Link
            href={`/student/notes?subject=${subjectCode}`}
            className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
          >
            All Notes →
          </Link>
        </div>
      </div>

      <SubjectNotesBody
        userId={userId}
        subjectCode={subjectCode}
        displayTitle={displayTitle}
        compact
      />
    </div>
  );
}

export function SubjectNotesDrawer({
  isOpen,
  onClose,
  userId,
  subjectCode,
  displayTitle,
}: SubjectNotesSharedProps & { isOpen: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-slate-950/50 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-[100dvh] bg-white dark:bg-slate-900 border-l border-canvas-border dark:border-slate-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex-shrink-0 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-indigo-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 flex items-center justify-center flex-shrink-0">
              <NotebookPen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate">{displayTitle} Notes</h2>
              <p className="text-[11px] text-indigo-200 truncate">
                Submit as many notes as you need — saved to My Study Notes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Notes Drawer"
            className="p-1.5 rounded-lg text-indigo-200 hover:text-white hover:bg-indigo-800 transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Drawer Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          <SubjectNotesBody
            userId={userId}
            subjectCode={subjectCode}
            displayTitle={displayTitle}
            autoFocusInput
          />
        </div>

        {/* Drawer Footer */}
        <div className="flex-shrink-0 px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-2">
          <Link
            href={`/student/notes?subject=${subjectCode}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-400 hover:underline"
          >
            <span>Open Full Study Notes Hub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function FloatingQuickNoteButton({
  userId,
  subjectCode,
  onClick,
}: {
  userId?: string;
  subjectCode: SubjectCode;
  onClick: () => void;
}) {
  const count = useSubjectNotesCount(userId, subjectCode);

  return (
    <button
      type="button"
      onClick={onClick}
      title="Add or view notes for this subject"
      className="fixed bottom-20 right-4 sm:bottom-24 sm:right-5 z-[55] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-indigo-900 hover:bg-indigo-800 text-white border border-cyan-400/50 shadow-xl hover:shadow-2xl transition-all cursor-pointer group"
    >
      <Plus className="w-4 h-4 text-cyan-400 group-hover:rotate-90 transition-transform" />
      <span className="text-xs font-extrabold tracking-tight">Add Note</span>
      {count > 0 && (
        <span className="px-1.5 py-0.5 rounded-full bg-cyan-500 text-indigo-950 font-mono text-[10px] font-black">
          {count}
        </span>
      )}
    </button>
  );
}
