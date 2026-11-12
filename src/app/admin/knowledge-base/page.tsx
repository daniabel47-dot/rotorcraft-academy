"use client";

import React, { useState, useEffect, useRef } from "react";
import { RAG_KNOWLEDGE_BASE } from "@/lib/data/ragKnowledgeBase";
import { KnowledgeChunk, SubjectCode } from "@/types";
import { SUBJECTS } from "@/lib/data/subjects";
import { 
  KnowledgeBaseManager, 
  parseAndBuildKnowledgeChunks, 
  IngestionAuditReport, 
  VERIFIED_MANUAL_TEMPLATES,
  FIXED_WING_FORBIDDEN 
} from "@/lib/ragKnowledgeStore";
import { 
  UploadCloud, 
  Search, 
  FileText, 
  CheckCircle2, 
  ShieldCheck, 
  Layers,
  Cpu,
  AlertTriangle,
  XCircle,
  Trash2,
  Download,
  RotateCcw,
  Sparkles,
  FileUp,
  BookOpen,
  ChevronRight,
  ShieldAlert,
  ArrowRight
} from "lucide-react";

export default function AdminKnowledgeBasePage() {
  const [chunks, setChunks] = useState<KnowledgeChunk[]>([]);
  const [search, setSearch] = useState("");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>("ALL");

  // Ingestion Form State
  const [manualTitle, setManualTitle] = useState("");
  const [targetSubject, setTargetSubject] = useState<SubjectCode | "AUTO">("AUTO");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContentText, setFileContentText] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [auditReport, setAuditReport] = useState<IngestionAuditReport | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync chunks from manager
  const syncChunks = () => {
    setChunks(KnowledgeBaseManager.getAllChunks());
  };

  useEffect(() => {
    syncChunks();
    window.addEventListener("rotorcraft_knowledge_updated", syncChunks);
    return () => window.removeEventListener("rotorcraft_knowledge_updated", syncChunks);
  }, []);

  // Filter chunks
  const filteredChunks = chunks.filter((c) => {
    if (selectedSubjectFilter !== "ALL" && c.subject_code !== selectedSubjectFilter) {
      return false;
    }
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      c.source_chapter.toLowerCase().includes(s) ||
      c.content.toLowerCase().includes(s) ||
      c.citation.toLowerCase().includes(s) ||
      c.source_title.toLowerCase().includes(s) ||
      c.keywords.some((k) => k.toLowerCase().includes(s))
    );
  });

  // Handle Real File Selection
  const handleFileChange = (file: File) => {
    setSelectedFile(file);
    if (!manualTitle) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      setManualTitle(cleanName);
    }

    // Read file content
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === "string") {
        setFileContentText(result);
      } else if (result instanceof ArrayBuffer) {
        // Decode text tokens from binary files
        const decoder = new TextDecoder("utf-8", { fatal: false });
        const decoded = decoder.decode(result);
        // Extract printable ASCII/text segments
        const printable = decoded.replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s{2,}/g, " ");
        setFileContentText(printable);
      }
    };

    if (file.type.includes("text") || file.name.endsWith(".txt") || file.name.endsWith(".md") || file.name.endsWith(".json")) {
      reader.readAsText(file);
    } else {
      // PDF, DOCX or other binaries
      reader.readAsArrayBuffer(file);
    }
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // Quick-Load Verified Template
  const handleLoadTemplate = (templateId: string) => {
    const t = VERIFIED_MANUAL_TEMPLATES.find((x) => x.id === templateId);
    if (!t) return;

    setManualTitle(t.title);
    setTargetSubject(t.subjectCode);
    setFileContentText(t.sampleContent);

    // Create a mock File object
    const mockFile = new File([t.sampleContent], t.fileName, { type: "text/plain" });
    setSelectedFile(mockFile);
    setAuditReport(null);
  };

  // Process Document & Run Rotary Isolation Guardrail
  const handleProcessDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileContentText || !manualTitle) return;

    setIsProcessing(true);

    setTimeout(() => {
      const subjectToUse = targetSubject === "AUTO" ? undefined : targetSubject;
      const report = parseAndBuildKnowledgeChunks(
        fileContentText,
        manualTitle,
        selectedFile ? selectedFile.name : `${manualTitle}.pdf`,
        selectedFile ? selectedFile.size : fileContentText.length,
        subjectToUse
      );

      setAuditReport(report);
      setIsProcessing(false);
    }, 600);
  };

  // Commit Accepted Chunks into Vector Knowledge Store
  const handleCommitChunks = () => {
    if (!auditReport || auditReport.acceptedRotaryChunks.length === 0) return;

    KnowledgeBaseManager.addChunks(auditReport.acceptedRotaryChunks);
    setSuccessBanner(
      `Successfully indexed ${auditReport.acceptedRotaryChunks.length} rotary knowledge chunks into the Vector Knowledge Store! Active tutor grounding updated.`
    );
    setAuditReport(null);
    setSelectedFile(null);
    setFileContentText("");
    setManualTitle("");

    setTimeout(() => {
      setSuccessBanner(null);
    }, 6000);
  };

  // Delete Individual Chunk
  const handleDeleteChunk = (chunkId: string) => {
    KnowledgeBaseManager.deleteChunk(chunkId);
  };

  // Reset to default baseline RAG
  const handleResetToFactory = () => {
    if (confirm("Reset knowledge base to factory baseline (10 official PPL-H chunks)? Custom ingested manuals will be cleared.")) {
      KnowledgeBaseManager.resetToDefault();
    }
  };

  // Export knowledge base as JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(chunks, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `rotorcraft_rag_knowledge_store_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold text-cyan-700 bg-cyan-100 px-2 py-0.5 rounded uppercase tracking-wider">
              Closed RAG Pipeline (PRD 6.1)
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-emerald-700">Strict Rotary-Wing Grounding</span>
          </div>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Vector Knowledge Store & Manual Ingestion
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ingest official flight manuals (PDF/DOCX/TXT), build 500-word index knowledge chunks, and enforce the Rotary Isolation Guardrail against fixed-wing contamination.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-xs bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
            <Cpu className="w-4 h-4 text-cyan-600" />
            <span className="font-bold text-slate-800">{chunks.length} Active Vector Chunks</span>
          </div>

          <button
            onClick={handleExportJSON}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs"
            title="Export knowledge store as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {successBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            onClick={() => setSuccessBanner(null)}
            className="text-emerald-700 hover:text-emerald-950 text-sm font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Document Ingestion & Chunking Panel */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card space-y-6">
        <div>
          <h2 className="text-base font-bold text-indigo-950 flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-cyan-600" />
            <span>Ingest Verified PPL(H) Manual or Flight Syllabus</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Documents uploaded here are segmented into 500-word chunks with metadata and embedded into the vector store.
          </p>
        </div>

        {/* Quick-Select Verified Rotary Manual Templates */}
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Quick-Select Verified Rotary Manuals (Instant Ingestion Test):
          </label>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {VERIFIED_MANUAL_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleLoadTemplate(t.id)}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-cyan-50/50 hover:border-cyan-300 text-left transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-900 text-cyan-400">
                    {t.subjectCode}
                  </span>
                  {t.id === "MIXED_GA_BENCHMARK" && (
                    <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-amber-100 text-amber-800">
                      Guardrail Test
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-950 truncate">
                  {t.title}
                </div>
                <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                  {t.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleProcessDocument} className="space-y-4 pt-2 border-t border-slate-100">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              isDragging
                ? "border-cyan-500 bg-cyan-50/60 ring-4 ring-cyan-500/20"
                : selectedFile
                ? "border-emerald-400 bg-emerald-50/40"
                : "border-slate-300 hover:border-cyan-400 bg-slate-50/50 hover:bg-slate-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.txt,.md,.json"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
              className="hidden"
            />

            {selectedFile ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-slate-900">{selectedFile.name}</div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type || "Document"} • Ready to Parse
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    setFileContentText("");
                  }}
                  className="ml-4 px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded"
                >
                  Change File
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <FileUp className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-800">
                  Click to browse or drag & drop flight manual here
                </div>
                <p className="text-[11px] text-slate-500">
                  Supports PDF, DOCX, TXT, and Markdown rotorcraft publications
                </p>
              </div>
            )}
          </div>

          {/* Metadata Controls */}
          <div className="grid sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Manual Title / Document Citation
              </label>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="e.g., Bell 206 JetRanger Rotorcraft Flight Manual (RFM)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                PPL(H) Subject Scope
              </label>
              <select
                value={targetSubject}
                onChange={(e) => setTargetSubject(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:border-cyan-500"
              >
                <option value="AUTO">Auto-Detect from Content</option>
                {SUBJECTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Rotary Isolation Guardrail active • 500-word target chunk size</span>
            </div>

            <button
              type="submit"
              disabled={isProcessing || !fileContentText || !manualTitle}
              className="px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-40 text-cyan-400 font-bold text-xs flex items-center gap-2 transition-all shadow-sm"
            >
              {isProcessing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                  <span>Parsing & Vectorizing Segments...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Process & Vectorize Document</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Ingestion & Rotary Guardrail Audit Modal / Report */}
      {auditReport && (
        <div className="bg-white rounded-2xl border-2 border-cyan-500 shadow-card p-6 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
                  Rotary Guardrail Audit Results
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-semibold text-slate-700">{auditReport.documentTitle}</span>
              </div>
              <h3 className="text-lg font-black text-indigo-950">
                Segment Parsing & Knowledge Chunk Builder Inspection
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAuditReport(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCommitChunks}
                disabled={auditReport.acceptedRotaryChunks.length === 0}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Commit {auditReport.acceptedRotaryChunks.length} Chunks to Vector Store</span>
              </button>
            </div>
          </div>

          {/* Audit Metrics */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Segments Analyzed
              </div>
              <div className="text-2xl font-black text-indigo-950">
                {auditReport.totalSegmentsAnalyzed}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                {auditReport.totalWords} Total Words Parsed
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Accepted Rotary Chunks</span>
              </div>
              <div className="text-2xl font-black text-emerald-950">
                {auditReport.acceptedRotaryChunks.length}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-semibold">
                Verified helicopter aerodynamics & systems
              </div>
            </div>

            <div className={`p-4 rounded-xl border ${
              auditReport.rejectedSegments.length > 0 
                ? "bg-red-50 border-red-200 text-red-950" 
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}>
              <div className="text-[11px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                <span>Fixed-Wing Segments Blocked</span>
              </div>
              <div className="text-2xl font-black">
                {auditReport.rejectedSegments.length}
              </div>
              <div className="text-[11px] mt-0.5 font-semibold text-red-800">
                {auditReport.rejectedSegments.length > 0
                  ? "Quarantined by Rotary Isolation Guardrail"
                  : "Zero non-rotary contamination detected"}
              </div>
            </div>
          </div>

          {/* Accepted Chunks Preview */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Rotary Chunks Ready for Indexing ({auditReport.acceptedRotaryChunks.length})</span>
            </h4>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
              {auditReport.acceptedRotaryChunks.map((chunk) => (
                <div key={chunk.chunk_id} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                        {chunk.chunk_id}
                      </span>
                      <span className="font-bold text-slate-900">{chunk.source_chapter}</span>
                    </div>
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-800">
                      {chunk.subject_code}
                    </span>
                  </div>

                  <p className="text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200 mb-2">
                    {chunk.content}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <div className="flex items-center gap-1">
                      {chunk.keywords.map((kw, idx) => (
                        <span key={idx} className="bg-slate-100 text-slate-700 px-1 rounded text-[10px]">
                          #{kw}
                        </span>
                      ))}
                    </div>
                    <span className="italic">{chunk.citation}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quarantined Fixed-Wing Segments Preview */}
          {auditReport.rejectedSegments.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-red-200">
              <h4 className="text-xs font-bold text-red-900 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <span>Quarantined Non-Rotary Segments ({auditReport.rejectedSegments.length})</span>
              </h4>

              <div className="space-y-2.5">
                {auditReport.rejectedSegments.map((rej, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs">
                    <div className="flex items-center justify-between mb-1 font-bold text-red-950">
                      <span>{rej.chapter}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-red-200 text-red-900">
                        BLOCKED
                      </span>
                    </div>
                    <p className="text-slate-700 italic mb-2 line-clamp-2">
                      &quot;{rej.textSnippet}&quot;
                    </p>
                    <div className="p-2 rounded bg-white/90 border border-red-200 text-red-800 text-[11px] font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
                      <span>{rej.reason}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Chunks Explorer */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-card p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2 uppercase tracking-wider text-xs">
              <Layers className="w-4 h-4 text-cyan-600" />
              <span>Active Indexed Knowledge Chunks ({filteredChunks.length})</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Vector embeddings powering semantic RAG grounding in the AI Ground School Tutor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Subject Filter */}
            <select
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-slate-50 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Subjects ({chunks.length})</option>
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} - {s.name}
                </option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search text, citation, or #keyword..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Reset to Factory Button */}
            <button
              onClick={handleResetToFactory}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:bg-red-50"
              title="Reset knowledge base to factory baseline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Chunks List */}
        {filteredChunks.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
            No knowledge chunks match your current filter. Try clearing the search query or selecting &quot;All Subjects&quot;.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredChunks.map((chunk) => {
              const isCustom = chunk.chunk_id.startsWith("INGEST-");

              return (
                <div
                  key={chunk.chunk_id}
                  className={`p-5 rounded-xl border transition-all ${
                    isCustom
                      ? "border-cyan-300 bg-cyan-50/20 hover:border-cyan-400"
                      : "border-slate-200 bg-slate-50/60 hover:border-cyan-400"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                        {chunk.chunk_id}
                      </span>
                      {isCustom && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-800">
                          CUSTOM INGESTED
                        </span>
                      )}
                      <span className="font-bold text-slate-900 text-xs">
                        {chunk.source_chapter}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-indigo-900 bg-cyan-100 px-2 py-0.5 rounded">
                        {chunk.subject_code}
                      </span>
                      {isCustom && (
                        <button
                          onClick={() => handleDeleteChunk(chunk.chunk_id)}
                          className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Delete custom chunk"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 font-mono mb-2">
                    {chunk.source_title}
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-3.5 rounded-lg border border-slate-200 mb-3">
                    {chunk.content}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                    <div className="flex flex-wrap gap-1">
                      {chunk.keywords.map((kw, i) => (
                        <span key={i} className="px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-700 font-mono">
                          #{kw}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-slate-400">768-dim vector embedding</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-cyan-800 font-semibold italic">
                        {chunk.citation}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
