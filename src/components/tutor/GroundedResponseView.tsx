"use client";

import React, { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Quote, FileText } from "lucide-react";
import { GroundedSourceCitation, GroundingSupportSpan } from "@/types";

interface GroundedResponseViewProps {
  text: string;
  citations?: string[];
  sourceCitations?: GroundedSourceCitation[];
  groundingSupports?: GroundingSupportSpan[];
  compact?: boolean;
}

/**
 * Renders inline bold (**text**), markdown headings (### Title), and horizontal rules (---)
 * cleanly without altering character offset positions used by groundingSupports.
 */
function renderInlineBold(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function renderInlineFormatting(segment: string, keyPrefix: string): React.ReactNode[] {
  const lines = segment.split("\n");
  const out: React.ReactNode[] = [];

  lines.forEach((line, lIdx) => {
    const trimmed = line.trim();
    const isLast = lIdx === lines.length - 1;

    if (trimmed === "---" || trimmed === "***") {
      out.push(
        <span
          key={`${keyPrefix}-hr-${lIdx}`}
          className="block my-2 border-t border-slate-200 dark:border-slate-700"
        />
      );
      return;
    }

    const headingMatch = line.match(/^\s*#{1,4}\s+(.+)$/);
    if (headingMatch) {
      out.push(
        <span
          key={`${keyPrefix}-h-${lIdx}`}
          className="block font-bold text-indigo-950 dark:text-cyan-200 mt-2 mb-0.5 text-[13px] sm:text-sm"
        >
          {renderInlineBold(headingMatch[1], `${keyPrefix}-hb-${lIdx}`)}
        </span>
      );
      return;
    }

    out.push(
      <React.Fragment key={`${keyPrefix}-l-${lIdx}`}>
        {renderInlineBold(line, `${keyPrefix}-lb-${lIdx}`)}
        {!isLast && "\n"}
      </React.Fragment>
    );
  });

  return out;
}

export function GroundedResponseView({
  text,
  citations,
  sourceCitations,
  groundingSupports,
  compact = false,
}: GroundedResponseViewProps) {
  const [activeCitationIndex, setActiveCitationIndex] = useState<number | null>(null);
  const [showAllSources, setShowAllSources] = useState(false);

  const hasRichSources = Array.isArray(sourceCitations) && sourceCitations.length > 0;

  const toggleCitation = (idx: number) => {
    setActiveCitationIndex((prev) => (prev === idx ? null : idx));
  };

  // Build text segments with NotebookLM-style inline clickable [1] [2] badges
  const renderAnnotatedText = () => {
    if (!hasRichSources || !groundingSupports || groundingSupports.length === 0) {
      return <div className="whitespace-pre-line">{renderInlineFormatting(text, "plain")}</div>;
    }

    // Group citation indices by insertion position (endIndex) so multiple supports at the same end merge cleanly
    const insertionMap = new Map<number, Set<number>>();
    for (const sup of groundingSupports) {
      if (
        typeof sup.endIndex !== "number" ||
        sup.endIndex <= 0 ||
        sup.endIndex > text.length ||
        !sup.citationIndices?.length
      ) {
        continue;
      }
      if (!insertionMap.has(sup.endIndex)) {
        insertionMap.set(sup.endIndex, new Set<number>());
      }
      const set = insertionMap.get(sup.endIndex)!;
      for (const cIdx of sup.citationIndices) {
        set.add(cIdx);
      }
    }

    const sortedPositions = Array.from(insertionMap.keys()).sort((a, b) => a - b);
    if (sortedPositions.length === 0) {
      return <div className="whitespace-pre-line">{renderInlineFormatting(text, "plain2")}</div>;
    }

    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    sortedPositions.forEach((pos, pIdx) => {
      if (pos > cursor) {
        const chunkText = text.slice(cursor, pos);
        nodes.push(
          <React.Fragment key={`seg-${pIdx}`}>
            {renderInlineFormatting(chunkText, `seg-${pIdx}`)}
          </React.Fragment>
        );
      }

      const indices = Array.from(insertionMap.get(pos)!).sort((a, b) => a - b);
      nodes.push(
        <span key={`chips-${pIdx}`} className="inline-flex items-center gap-0.5 mx-0.5 align-baseline">
          {indices.map((cIdx) => {
            const isSelected = activeCitationIndex === cIdx;
            const source = sourceCitations?.find((s) => s.index === cIdx);
            return (
              <button
                key={`chip-${pIdx}-${cIdx}`}
                type="button"
                onClick={() => toggleCitation(cIdx)}
                title={source ? `${source.title}${source.pageNumber ? ` (p. ${source.pageNumber})` : ""}` : `Source ${cIdx}`}
                className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  isSelected
                    ? "bg-cyan-600 text-white ring-2 ring-cyan-300 dark:ring-cyan-700 scale-105"
                    : "bg-cyan-100 dark:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-200 dark:hover:bg-cyan-800"
                }`}
              >
                {cIdx}
              </button>
            );
          })}
        </span>
      );

      cursor = pos;
    });

    if (cursor < text.length) {
      nodes.push(
        <React.Fragment key="seg-tail">
          {renderInlineFormatting(text.slice(cursor), "seg-tail")}
        </React.Fragment>
      );
    }

    return <div className="whitespace-pre-line">{nodes}</div>;
  };

  const activeSource =
    hasRichSources && activeCitationIndex !== null
      ? sourceCitations!.find((s) => s.index === activeCitationIndex) || null
      : null;

  return (
    <div className="space-y-2.5">
      {renderAnnotatedText()}

      {/* NotebookLM-Style Expandable Textbook Sources */}
      {hasRichSources && (
        <div className="mt-3 pt-2.5 border-t border-slate-200/90 dark:border-slate-700 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
              <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>SACAA Textbook Citations ({sourceCitations!.length})</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAllSources((prev) => !prev);
                if (!showAllSources) setActiveCitationIndex(null);
              }}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-cyan-700 dark:text-slate-400 dark:hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <span>{showAllSources ? "Hide excerpts" : "Inspect all excerpts"}</span>
              {showAllSources ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>

          {/* Clickable Source Pill Bar */}
          <div className="flex flex-wrap gap-1.5">
            {sourceCitations!.map((src) => {
              const isSelected = activeCitationIndex === src.index;
              const shortLabel = src.subjectCode
                ? `${src.subjectCode}${src.pageNumber ? ` • p.${src.pageNumber}` : ""}`
                : src.title.slice(0, 28);
              return (
                <button
                  key={src.index}
                  type="button"
                  onClick={() => toggleCitation(src.index)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-cyan-600 text-white border-cyan-600 shadow-xs"
                      : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-cyan-400 hover:bg-cyan-50/60 dark:hover:bg-slate-800"
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full font-mono text-[9px] font-bold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-cyan-100 dark:bg-cyan-900/70 text-cyan-800 dark:text-cyan-200"
                    }`}
                  >
                    {src.index}
                  </span>
                  <span className="truncate max-w-[180px]">{shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Focused Single Citation Excerpt Card (when clicking inline [1] or pill) */}
          {activeSource && !showAllSources && (
            <div className="rounded-xl border border-cyan-300 dark:border-cyan-800 bg-cyan-50/50 dark:bg-slate-900/90 p-3 space-y-1.5 animate-fadeIn">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-cyan-600 text-white font-mono text-[10px] font-bold flex-shrink-0">
                    {activeSource.index}
                  </span>
                  <span className="text-[11px] font-bold text-indigo-950 dark:text-white truncate">
                    {activeSource.title}
                  </span>
                </div>
                {activeSource.pageNumber && (
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-900 text-cyan-300 flex-shrink-0">
                    Page {activeSource.pageNumber}
                  </span>
                )}
              </div>

              <div className="flex items-start gap-2 pl-2 border-l-2 border-cyan-500 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed bg-white/80 dark:bg-slate-950/60 rounded-r-lg p-2">
                <Quote className="w-3.5 h-3.5 text-cyan-600 flex-shrink-0 mt-0.5" />
                <p className={compact ? "line-clamp-6" : "whitespace-pre-line"}>
                  {activeSource.excerpt}
                </p>
              </div>
            </div>
          )}

          {/* Expanded All Sources List */}
          {showAllSources && (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1 animate-fadeIn">
              {sourceCitations!.map((src) => (
                <div
                  key={src.index}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-cyan-600 text-white font-mono text-[9px] font-bold flex-shrink-0">
                        {src.index}
                      </span>
                      <FileText className="w-3 h-3 text-cyan-600 flex-shrink-0" />
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                        {src.title}
                      </span>
                    </div>
                    {src.pageNumber && (
                      <span className="font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-400 flex-shrink-0">
                        p. {src.pageNumber}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pl-2 border-l-2 border-cyan-400/70 whitespace-pre-line">
                    &ldquo;{src.excerpt}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Backwards-Compatible Legacy Citations (e.g., welcome message or guardrail notes) */}
      {!hasRichSources && citations && citations.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 text-xs space-y-1">
          <div className="font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-1 uppercase tracking-wider text-[10px]">
            <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Source Manual Citation</span>
          </div>
          {citations.map((c, idx) => (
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
  );
}
