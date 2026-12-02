"use client";

import { useEffect } from "react";
import { applyLiveIndexedSubjects } from "@/lib/data/subjects";

/**
 * Silently syncs live Knowledge Base indexed subjects once on mount and
 * whenever the Knowledge Base is updated, automatically unlocking any
 * "Coming Soon" subject (e.g., COM_H) the moment PDF resources are uploaded.
 */
export function SubjectAvailabilitySync() {
  useEffect(() => {
    let cancelled = false;

    const syncFromKnowledgeBase = async () => {
      try {
        const res = await fetch("/api/knowledge-base", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.indexedSubjects)) {
          applyLiveIndexedSubjects(data.indexedSubjects);
        }
      } catch {
        // Non-fatal network fallback
      }
    };

    syncFromKnowledgeBase();

    const handleUpdate = () => {
      syncFromKnowledgeBase();
    };
    window.addEventListener("rotorcraft_knowledge_base_updated", handleUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener("rotorcraft_knowledge_base_updated", handleUpdate);
    };
  }, []);

  return null;
}
