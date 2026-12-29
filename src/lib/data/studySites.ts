import type { SubjectCode } from "@/types";

export interface StudySiteConfig {
  subjectCode: SubjectCode;
  title: string;
  subtitle: string;
  badge: string;
  htmlPath: string;
  sectionCount: number;
  topicCount: number;
  interactiveLabs: string[];
  updatedAt: string;
}

/**
 * Registry of Interactive Field Briefing Sites (Gemini Notebook Sites)
 * mapped by SACAA subject code. Each HTML file lives in /public/study-sites/
 * and loads /study-sites/bridge.js for per-student state persistence and
 * seamless auto-sizing inside the Student Subject Overview page.
 */
export const STUDY_SITES: Partial<Record<SubjectCode, StudySiteConfig>> = {
  ALW_H: {
    subjectCode: "ALW_H",
    title: "Air Law for the Private Pilot",
    subtitle: "Interactive PPL Field Briefing",
    badge: "INTERACTIVE FIELD BRIEFING",
    htmlPath: "/study-sites/ALW_H.html",
    sectionCount: 6,
    topicCount: 12,
    interactiveLabs: [
      "Airspace Class & VMC Explorer",
      "Right-of-Way Tactical Scenario Lab",
      "Aldis Lamp Light-Gun Decoder",
      "Aerodrome Signal Square",
      "Semicircular Cruising Level Explorer",
      "High to Low, Look Out Below Simulator",
    ],
    updatedAt: "2026-12-29",
  },
};

export function getStudySite(subjectCode: SubjectCode): StudySiteConfig | null {
  return STUDY_SITES[subjectCode] ?? null;
}
