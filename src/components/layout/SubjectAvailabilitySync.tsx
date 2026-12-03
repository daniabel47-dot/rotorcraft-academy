"use client";

import { useEffect } from "react";
import { applyLiveIndexedSubjects } from "@/lib/data/subjects";
import { SubjectOverviewStore } from "@/lib/data/subjectOverviews";

/**
 * Silently syncs live Knowledge Base indexed subjects and Super Admin Subject Overview
 * overrides once on mount and whenever the Knowledge Base is updated.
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
    SubjectOverviewStore.fetchOverridesFromServer();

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
