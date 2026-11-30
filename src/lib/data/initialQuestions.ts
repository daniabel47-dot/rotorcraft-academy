import { Question } from "@/types";

// Legacy demo question IDs purged from production.
export const LEGACY_DEMO_QUESTION_IDS = new Set<string>([
  "POFH-00101",
  "POFH-00102",
  "POFH-00103",
  "POFH-00104",
  "POFH-00105",
  "POFH-00106",
  "ATGH-00201",
  "ATGH-00202",
  "ATGH-00203",
  "FPPH-00301",
  "FPPH-00302",
  "FPPH-00303",
  "ALWH-00401",
  "ALWH-00402",
  "METH-00501",
  "METH-00502",
  "HPH-00601",
  "HPH-00602",
  "NAVH-00701",
  "NAVH-00702",
  "COMH-00801",
  "COMH-00802",
]);

// All demo questions have been removed — 0 initial questions.
// Official SACAA PPL(H) questions are uploaded by the Super Admin.
export const INITIAL_QUESTIONS: Question[] = [];
