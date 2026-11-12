"use client";

import React, { useState } from "react";
import { RAG_KNOWLEDGE_BASE } from "@/lib/data/ragKnowledgeBase";
import { KnowledgeChunk } from "@/types";
import { 
  BookMarked, 
  UploadCloud, 
  Search, 
  FileText, 
  CheckCircle2, 
  ShieldCheck, 
  Layers,
  Cpu
} from "lucide-react";

export default function AdminKnowledgeBasePage() {
  const [chunks, setChunks] = useState<KnowledgeChunk[]>(RAG_KNOWLEDGE_BASE);
  const [search, setSearch] = useState("");
  const [uploadedManualName, setUploadedManualName] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const filtered = chunks.filter((c) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      c.source_chapter.toLowerCase().includes(s) ||
      c.content.toLowerCase().includes(s) ||
      c.citation.toLowerCase().includes(s) ||
      c.keywords.some((k) => k.toLowerCase().includes(s))
    );
  });

  const handleSimulateUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedManualName) return;

    const newChunk: KnowledgeChunk = {
      chunk_id: `INGEST-${Date.now().toString().slice(-4)}`,
      source_title: uploadedManualName,
      source_chapter: "Section 5: Performance & Limitations",
      subject_code: "FPP_H",
      keywords: ["density altitude", "hover ceiling", "gross weight", "vne limits"],
      content: "Ingested verification excerpt: Density altitude significantly impacts rotor blade aerodynamic efficiency and engine power output. At high pressure altitudes and elevated temperatures, rotor blade profile drag increases relative to generated lift, necessitating higher collective pitch and reducing hover ceiling.",
      citation: `Source: ${uploadedManualName}, Ingested Chunk #001`,
    };

    setChunks((prev) => [newChunk, ...prev]);
    setUploadedManualName("");
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 4000);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-cyan-600 uppercase tracking-wider block mb-1">
            Closed RAG Pipeline (PRD 6.1)
          </span>
          <h1 className="text-2xl font-black text-indigo-950 tracking-tight">
            Vector Knowledge Store & Manual Ingestion
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ingest official PDFs/DOCX, segment into 500-word chunks, and inspect vector embeddings grounding the AI Ground Tutor.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
          <Cpu className="w-4 h-4 text-cyan-600" />
          <span className="font-bold text-slate-800">{chunks.length} Active Vector Chunks</span>
        </div>
      </div>

      {/* Ingest Upload Box */}
      <div className="bg-white rounded-2xl border border-canvas-border p-6 shadow-card">
        <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-950 mb-2 flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-cyan-600" />
          Ingest Verified PPL(H) Manual or Flight Syllabus (PDF / DOCX)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Documents uploaded here are segmented into 500-word chunks with metadata and embedded into the vector store.
        </p>

        {uploadSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Document vectorized! Successfully embedded into knowledge store.</span>
          </div>
        )}

        <form onSubmit={handleSimulateUpload} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={uploadedManualName}
            onChange={(e) => setUploadedManualName(e.target.value)}
            placeholder="e.g., Bell 206 JetRanger Rotorcraft Flight Manual (RFM)"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-cyan-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Process & Vectorize Document</span>
          </button>
        </form>
      </div>

      {/* Chunks Explorer */}
      <div className="bg-white rounded-2xl border border-canvas-border shadow-card p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2 uppercase tracking-wider text-xs">
            <Layers className="w-4 h-4 text-cyan-600" />
            Indexed Knowledge Chunks ({filtered.length})
          </h3>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chunk text or citation..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="space-y-4">
          {filtered.map((chunk) => (
            <div
              key={chunk.chunk_id}
              className="p-5 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-cyan-400 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-900 text-cyan-400">
                    {chunk.chunk_id}
                  </span>
                  <span className="font-bold text-slate-900 text-xs">
                    {chunk.source_chapter}
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold text-indigo-900 bg-cyan-100 px-2 py-0.5 rounded">
                  {chunk.subject_code}
                </span>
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
                <span className="font-mono text-cyan-800 font-semibold italic">
                  {chunk.citation}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
