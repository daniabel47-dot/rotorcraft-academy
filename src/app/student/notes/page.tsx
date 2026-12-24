"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SUBJECTS } from "@/lib/data/subjects";
import { getRecommendedSubjects } from "@/lib/data/subjectOverviews";
import { OptionalSubjectManager } from "@/lib/optionalSubjects";
import { ProfileManager } from "@/lib/profileManager";
import {
  OverviewNoteEntry,
  StudentNote,
  StudentNotesManager,
  STUDY_NOTES_UPDATED_EVENT,
} from "@/lib/studentNotes";
import { NoteViewerModal, ViewingNoteData } from "@/components/student/NoteViewerModal";
import { Subject, SubjectCode, UserProfile } from "@/types";
import {
  BookOpen,
  Check,
  Compass,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  NotebookPen,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

type NoteFilterTab = "ALL" | "OVERVIEW" | "CUSTOM" | "PINNED";

interface EditorState {
  mode: "CREATE_CUSTOM" | "EDIT_CUSTOM" | "EDIT_OVERVIEW";
  noteId?: string;
  title: string;
  content: string;
  subjectCode: SubjectCode | "GENERAL";
  pinned: boolean;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return "Saved locally";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts) || ts <= 0) return "Saved locally";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 7 * 86400) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StudentNotesContent() {
  const searchParams = useSearchParams();
  const initialSubjectParam = (searchParams.get("subject") || "").toUpperCase();

  const [profile, setProfile] = useState<UserProfile>(() => ProfileManager.getProfile());
  const [optionalSubjects, setOptionalSubjects] = useState<Subject[]>(() =>
    OptionalSubjectManager.getOptionalSubjects()
  );
  const [customNotes, setCustomNotes] = useState<StudentNote[]>([]);
  const [overviewNotes, setOverviewNotes] = useState<OverviewNoteEntry[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<NoteFilterTab>("ALL");
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubjectParam || "ALL");

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [viewingNote, setViewingNote] = useState<ViewingNoteData | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableSubjects = useMemo(() => {
    const assignedSet =
      profile.assignedSubjects && profile.assignedSubjects.length > 0
        ? new Set(profile.assignedSubjects)
        : null;
    const mandatory = getRecommendedSubjects(SUBJECTS).filter(
      (s) => !assignedSet || assignedSet.has(s.code)
    );
    const optional = optionalSubjects.filter((s) => !assignedSet || assignedSet.has(s.code));
    return [...mandatory, ...optional];
  }, [profile.assignedSubjects, optionalSubjects]);

  const subjectLookup = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const s of [...SUBJECTS, ...optionalSubjects]) {
      map.set(s.code.toUpperCase(), s);
    }
    return map;
  }, [optionalSubjects]);

  const refreshNotes = useCallback((uid?: string, assignedSubjects?: SubjectCode[]) => {
    const p = ProfileManager.getProfile();
    const targetUid = uid ?? p?.id;
    const assigned = assignedSubjects ?? p?.assignedSubjects;
    const assignedSet = assigned && assigned.length > 0 ? new Set(assigned) : null;
    const allCodes = [...SUBJECTS, ...OptionalSubjectManager.getOptionalSubjects()]
      .filter((s) => !assignedSet || assignedSet.has(s.code))
      .map((s) => s.code);

    setCustomNotes(StudentNotesManager.getCustomNotes(targetUid));
    setOverviewNotes(StudentNotesManager.getOverviewNotes(targetUid, allCodes));
  }, []);

  useEffect(() => {
    let cancelled = false;

    const syncAll = () => {
      if (cancelled) return;
      const p = ProfileManager.getProfile();
      setProfile(p);
      setOptionalSubjects(OptionalSubjectManager.getOptionalSubjects());
      refreshNotes(p?.id, p?.assignedSubjects);
    };

    syncAll();

    OptionalSubjectManager.fetchFromServer().then((list) => {
      if (cancelled) return;
      if (Array.isArray(list)) {
        setOptionalSubjects(list);
        const p = ProfileManager.getProfile();
        refreshNotes(p?.id, p?.assignedSubjects);
      }
    });

    const active = ProfileManager.getProfile();
    if (active?.id) {
      StudentNotesManager.syncWithServer(active.id).then(() => {
        if (!cancelled) syncAll();
      });
    }

    window.addEventListener("rotorcraft_profile_updated", syncAll);
    window.addEventListener("rotorcraft_optional_subjects_updated", syncAll);
    window.addEventListener(STUDY_NOTES_UPDATED_EVENT, syncAll);
    return () => {
      cancelled = true;
      window.removeEventListener("rotorcraft_profile_updated", syncAll);
      window.removeEventListener("rotorcraft_optional_subjects_updated", syncAll);
      window.removeEventListener(STUDY_NOTES_UPDATED_EVENT, syncAll);
    };
  }, [refreshNotes]);

  const getSubjectLabel = useCallback(
    (code: string) => {
      if (!code || code === "GENERAL") return "General / All Subjects";
      const found = subjectLookup.get(code.toUpperCase());
      return found ? found.shortName || found.name : code;
    },
    [subjectLookup]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredOverviewNotes = useMemo(() => {
    if (activeTab === "CUSTOM" || activeTab === "PINNED") return [];
    return overviewNotes.filter((entry) => {
      if (selectedSubject !== "ALL" && entry.subjectCode.toUpperCase() !== selectedSubject) {
        return false;
      }
      if (!normalizedQuery) return true;
      const subj = subjectLookup.get(entry.subjectCode.toUpperCase());
      const haystack = `${entry.subjectCode} ${subj?.name || ""} ${subj?.shortName || ""} ${entry.content}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [overviewNotes, activeTab, selectedSubject, normalizedQuery, subjectLookup]);

  const filteredCustomNotes = useMemo(() => {
    if (activeTab === "OVERVIEW") return [];
    return customNotes.filter((note) => {
      if (activeTab === "PINNED" && !note.pinned) return false;
      if (selectedSubject !== "ALL" && note.subjectCode.toUpperCase() !== selectedSubject) {
        return false;
      }
      if (!normalizedQuery) return true;
      const subj = subjectLookup.get(note.subjectCode.toUpperCase());
      const haystack = `${note.title} ${note.content} ${note.subjectCode} ${subj?.name || ""} ${subj?.shortName || ""}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [customNotes, activeTab, selectedSubject, normalizedQuery, subjectLookup]);

  const pinnedCount = useMemo(
    () => customNotes.filter((n) => n.pinned).length,
    [customNotes]
  );
  const totalCount = customNotes.length + overviewNotes.length;
  const visibleCount = filteredCustomNotes.length + filteredOverviewNotes.length;

  const openCreateModal = () => {
    const defaultSubject =
      selectedSubject !== "ALL" ? (selectedSubject as SubjectCode | "GENERAL") : "GENERAL";
    setEditor({
      mode: "CREATE_CUSTOM",
      title: "",
      content: "",
      subjectCode: defaultSubject,
      pinned: false,
    });
  };

  const openEditCustomModal = (note: StudentNote) => {
    setEditor({
      mode: "EDIT_CUSTOM",
      noteId: note.id,
      title: note.title,
      content: note.content,
      subjectCode: note.subjectCode,
      pinned: Boolean(note.pinned),
    });
  };

  const openEditOverviewModal = (entry: OverviewNoteEntry) => {
    setEditor({
      mode: "EDIT_OVERVIEW",
      title: `${getSubjectLabel(entry.subjectCode)} — Study Overview Notes`,
      content: entry.content,
      subjectCode: entry.subjectCode,
      pinned: false,
    });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;

    if (editor.mode === "CREATE_CUSTOM") {
      if (!editor.title.trim() && !editor.content.trim()) return;
      StudentNotesManager.createNote(profile?.id, {
        title: editor.title.trim() || "Untitled Study Note",
        content: editor.content,
        subjectCode: editor.subjectCode,
        pinned: editor.pinned,
      });
    } else if (editor.mode === "EDIT_CUSTOM" && editor.noteId) {
      StudentNotesManager.updateNote(profile?.id, editor.noteId, {
        title: editor.title.trim() || "Untitled Study Note",
        content: editor.content,
        subjectCode: editor.subjectCode,
        pinned: editor.pinned,
      });
    } else if (editor.mode === "EDIT_OVERVIEW" && editor.subjectCode !== "GENERAL") {
      StudentNotesManager.saveOverviewNote(profile?.id, editor.subjectCode, editor.content);
    }

    setEditor(null);
    refreshNotes();
  };

  const handleDeleteCustomNote = (noteId: string) => {
    StudentNotesManager.deleteNote(profile?.id, noteId);
    setConfirmDeleteId(null);
    refreshNotes();
  };

  const handleClearOverviewNote = (subjectCode: SubjectCode) => {
    StudentNotesManager.saveOverviewNote(profile?.id, subjectCode, "");
    setConfirmDeleteId(null);
    refreshNotes();
  };

  const handleTogglePin = (noteId: string) => {
    StudentNotesManager.togglePin(profile?.id, noteId);
    refreshNotes();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setActiveTab("ALL");
    setSelectedSubject("ALL");
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 rounded-2xl p-6 sm:p-7 text-white border border-indigo-800/60 shadow-lg relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-cyan-500/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[11px] font-bold uppercase tracking-wider">
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Personal Study Notebook</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              My Study Notes
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed">
              Review everything you&apos;ve jotted down on your Subject Overviews, or create new notes for formulas, mnemonics, airspace rules, and instructor questions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Note</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-indigo-800/70">
          <div className="bg-indigo-950/60 border border-indigo-800/60 rounded-xl px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Total Notes
            </div>
            <div className="text-xl font-black text-white font-mono mt-0.5">{totalCount}</div>
          </div>
          <div className="bg-indigo-950/60 border border-indigo-800/60 rounded-xl px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Overview Notes
            </div>
            <div className="text-xl font-black text-cyan-300 font-mono mt-0.5">
              {overviewNotes.length}
            </div>
          </div>
          <div className="bg-indigo-950/60 border border-indigo-800/60 rounded-xl px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Custom Notes
            </div>
            <div className="text-xl font-black text-emerald-300 font-mono mt-0.5">
              {customNotes.length}
            </div>
          </div>
          <div className="bg-indigo-950/60 border border-indigo-800/60 rounded-xl px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Pinned
            </div>
            <div className="text-xl font-black text-amber-300 font-mono mt-0.5">{pinnedCount}</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-4 shadow-card space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search note titles, content, formulas, or subjects..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Subject Filter */}
          <div className="sm:w-64 flex-shrink-0">
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Filter by subject"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="ALL">All Subjects</option>
              <option value="GENERAL">General / All Subjects</option>
              {availableSubjects.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.shortName || s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Source Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: `All Notes (${totalCount})` },
                { key: "OVERVIEW", label: `Study Overviews (${overviewNotes.length})` },
                { key: "CUSTOM", label: `Custom Notes (${customNotes.length})` },
                { key: "PINNED", label: `Pinned (${pinnedCount})` },
              ] as { key: NoteFilterTab; label: string }[]
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? "bg-indigo-900 text-cyan-300 dark:bg-cyan-500 dark:text-indigo-950 shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {(searchQuery || activeTab !== "ALL" || selectedSubject !== "ALL") && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Empty States */}
      {totalCount === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 sm:p-14 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-600 dark:text-cyan-400 mx-auto flex items-center justify-center">
            <NotebookPen className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-black text-indigo-950 dark:text-white">
              Your study notebook is ready
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Create your first study note here, or jot notes inside any Subject Overview — they&apos;ll all appear together in this hub.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Note</span>
            </button>
            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-400 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors"
            >
              <Compass className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Open Study Overviews</span>
            </Link>
          </div>
        </div>
      ) : visibleCount === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-10 text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            No notes match your current filter
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try clearing your search query or switching to All Notes.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-300 text-xs font-bold transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Custom Notes Section */}
          {filteredCustomNotes.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Custom Study Notes ({filteredCustomNotes.length})</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCustomNotes.map((note) => {
                  const isConfirming = confirmDeleteId === note.id;
                  const openViewer = () =>
                    setViewingNote({
                      id: note.id,
                      kind: "CUSTOM",
                      title: note.title,
                      content: note.content,
                      subjectCode: note.subjectCode,
                      subjectLabel: getSubjectLabel(note.subjectCode),
                      pinned: Boolean(note.pinned),
                      createdAt: note.createdAt,
                      updatedAt: note.updatedAt,
                    });

                  return (
                    <article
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
                      className={`group bg-white dark:bg-slate-900 rounded-2xl border p-5 shadow-card flex flex-col justify-between gap-4 transition-all hover:shadow-md cursor-pointer ${
                        note.pinned
                          ? "border-amber-300 dark:border-amber-600/60 ring-1 ring-amber-200/60 dark:ring-amber-500/20"
                          : "border-canvas-border dark:border-slate-800 hover:border-cyan-400/60"
                      }`}
                    >
                      <div className="space-y-2.5 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200/70 dark:border-indigo-800 text-[10px] font-bold text-indigo-800 dark:text-cyan-300">
                              <BookOpen className="w-3 h-3" />
                              {getSubjectLabel(note.subjectCode)}
                            </span>
                            {note.pinned && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                <Pin className="w-2.5 h-2.5" />
                                Pinned
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTogglePin(note.id);
                            }}
                            title={note.pinned ? "Unpin note" : "Pin note to top"}
                            aria-label={note.pinned ? "Unpin note" : "Pin note"}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer flex-shrink-0 ${
                              note.pinned
                                ? "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/50"
                                : "text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                          >
                            {note.pinned ? (
                              <PinOff className="w-3.5 h-3.5" />
                            ) : (
                              <Pin className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <h3 className="text-sm font-black text-indigo-950 dark:text-white leading-snug break-words group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors">
                          {note.title}
                        </h3>

                        <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed line-clamp-6 break-words">
                          {note.content || "No content yet."}
                        </p>
                      </div>

                      <div
                        className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[10px] font-mono text-slate-400">
                          {formatRelativeTime(note.updatedAt)}
                        </span>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomNote(note.id)}
                              className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopy(note.id, `${note.title}\n\n${note.content}`)}
                              title="Copy note"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              {copiedId === note.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditCustomModal(note)}
                              title="Edit note"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/60 text-slate-700 dark:text-slate-200 hover:text-cyan-700 dark:hover:text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(note.id)}
                              title="Delete note"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Subject Overview Notes Section */}
          {filteredOverviewNotes.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Compass className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Study Overview Notes ({filteredOverviewNotes.length})</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredOverviewNotes.map((entry) => {
                  const keyId = `overview_${entry.subjectCode}`;
                  const isConfirming = confirmDeleteId === keyId;
                  const subj = subjectLookup.get(entry.subjectCode.toUpperCase());
                  const openViewer = () =>
                    setViewingNote({
                      id: keyId,
                      kind: "OVERVIEW",
                      title: `${subj?.shortName || subj?.name || entry.subjectCode} — Study Overview Notes`,
                      content: entry.content,
                      subjectCode: entry.subjectCode,
                      subjectLabel: subj?.shortName || subj?.name || entry.subjectCode,
                      updatedAt: entry.updatedAt,
                    });

                  return (
                    <article
                      key={entry.subjectCode}
                      onClick={openViewer}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openViewer();
                        }
                      }}
                      className="group bg-white dark:bg-slate-900 rounded-2xl border border-cyan-200/80 dark:border-cyan-900/70 p-5 shadow-card flex flex-col justify-between gap-4 hover:shadow-md hover:border-cyan-400 transition-all cursor-pointer"
                    >
                      <div className="space-y-2.5 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200 dark:border-cyan-800 text-[10px] font-bold text-cyan-800 dark:text-cyan-300">
                            <Compass className="w-3 h-3" />
                            Study Overview
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            {entry.subjectCode}
                          </span>
                        </div>

                        <h3 className="text-sm font-black text-indigo-950 dark:text-white leading-snug group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors">
                          {subj?.shortName || subj?.name || entry.subjectCode}
                        </h3>

                        <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed line-clamp-6 break-words">
                          {entry.content}
                        </p>
                      </div>

                      <div
                        className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-slate-400">
                            {formatRelativeTime(entry.updatedAt)}
                          </span>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleClearOverviewNote(entry.subjectCode)}
                                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Clear
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleCopy(keyId, entry.content)}
                                title="Copy note"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                              >
                                {copiedId === keyId ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditOverviewModal(entry)}
                                title="Edit overview note"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/60 text-slate-700 dark:text-slate-200 hover:text-cyan-700 dark:hover:text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(keyId)}
                                title="Clear overview note"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        <Link
                          href={`/student/subject/${entry.subjectCode}`}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-cyan-50 dark:hover:bg-cyan-950/50 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-indigo-900 dark:text-cyan-300 transition-colors"
                        >
                          <span>Open {subj?.shortName || entry.subjectCode} Overview</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Full Note Viewer Popup */}
      <NoteViewerModal
        note={viewingNote}
        onClose={() => setViewingNote(null)}
        onEdit={() => {
          if (!viewingNote) return;
          const target = viewingNote;
          setViewingNote(null);
          if (target.kind === "CUSTOM") {
            const match = customNotes.find((n) => n.id === target.id);
            if (match) openEditCustomModal(match);
          } else {
            const match = overviewNotes.find(
              (o) => o.subjectCode.toUpperCase() === target.subjectCode.toUpperCase()
            );
            if (match) openEditOverviewModal(match);
          }
        }}
        onTogglePin={
          viewingNote?.kind === "CUSTOM"
            ? () => {
                const updated = StudentNotesManager.togglePin(profile?.id, viewingNote.id);
                refreshNotes();
                if (updated) {
                  setViewingNote((prev) =>
                    prev ? { ...prev, pinned: Boolean(updated.pinned), updatedAt: updated.updatedAt } : prev
                  );
                }
              }
            : undefined
        }
      />

      {/* Create / Edit Note Modal */}
      {editor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn"
          onClick={() => setEditor(null)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <NotebookPen className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-indigo-950 dark:text-white">
                    {editor.mode === "CREATE_CUSTOM"
                      ? "Create Study Note"
                      : editor.mode === "EDIT_CUSTOM"
                      ? "Edit Study Note"
                      : "Edit Subject Overview Note"}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {editor.mode === "EDIT_OVERVIEW"
                      ? "Changes sync automatically with your Subject Overview scratchpad."
                      : "Saved to your notebook and synced across sessions."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditor(null)}
                aria-label="Close editor"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="p-6 space-y-4">
              {editor.mode !== "EDIT_OVERVIEW" ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor="note-title-input"
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Note Title
                    </label>
                    <input
                      id="note-title-input"
                      type="text"
                      value={editor.title}
                      onChange={(e) =>
                        setEditor((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                      }
                      placeholder="e.g., Autorotation Flare Checklist, QNH vs QFE..."
                      autoFocus
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="note-subject-select"
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      Subject
                    </label>
                    <select
                      id="note-subject-select"
                      value={editor.subjectCode}
                      onChange={(e) =>
                        setEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                subjectCode: e.target.value as SubjectCode | "GENERAL",
                              }
                            : prev
                        )
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="GENERAL">General / All Subjects</option>
                      {availableSubjects.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.shortName || s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800">
                  <span className="text-xs font-bold text-cyan-900 dark:text-cyan-200">
                    {editor.title}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-400">
                    {editor.subjectCode}
                  </span>
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="note-content-textarea"
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Notes
                </label>
                <textarea
                  id="note-content-textarea"
                  rows={8}
                  value={editor.content}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, content: e.target.value } : prev))
                  }
                  placeholder="Write your study notes, formulas, mnemonics, SACAA memory items, or questions for your instructor..."
                  autoFocus={editor.mode === "EDIT_OVERVIEW"}
                  className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500 resize-y leading-relaxed"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                {editor.mode !== "EDIT_OVERVIEW" ? (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editor.pinned}
                      onChange={(e) =>
                        setEditor((prev) =>
                          prev ? { ...prev, pinned: e.target.checked } : prev
                        )
                      }
                      className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                    />
                    <Pin className="w-3.5 h-3.5 text-amber-500" />
                    <span>Pin this note to top</span>
                  </label>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Clearing all text removes it from your active notes list.
                  </span>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      editor.mode !== "EDIT_OVERVIEW" &&
                      !editor.title.trim() &&
                      !editor.content.trim()
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-indigo-950 font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {editor.mode === "CREATE_CUSTOM" ? "Save Note" : "Save Changes"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentNotesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500">Loading study notes...</div>
      }
    >
      <StudentNotesContent />
    </Suspense>
  );
}
