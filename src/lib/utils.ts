import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Question, QuestionOption } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatScoreColor(score: number): string {
  if (score >= 75) return 'text-aviation-emerald';
  if (score >= 60) return 'text-aviation-amber';
  return 'text-aviation-crimson';
}

export function formatScoreBg(score: number): string {
  if (score >= 75) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (score >= 60) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-red-50 text-red-700 border-red-200';
}

const OPTION_LETTERS: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

/**
 * Shuffles the options of a question randomly and reassigns their option_id
 * to 'A', 'B', 'C', 'D' so the correct answer is dynamically distributed across all positions.
 */
export function shuffleQuestionOptions<T extends Question>(question: T): T {
  if (!question || !question.options || question.options.length < 2) {
    return question;
  }

  // Clone options
  const optionsCopy = [...question.options];

  // Fisher-Yates random shuffle
  for (let i = optionsCopy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = optionsCopy[i];
    optionsCopy[i] = optionsCopy[j];
    optionsCopy[j] = temp;
  }

  // Re-map option_id to 'A', 'B', 'C', 'D' according to new shuffled position
  const remappedOptions: QuestionOption[] = optionsCopy.map((opt, idx) => ({
    ...opt,
    option_id: (OPTION_LETTERS[idx] || 'A') as 'A' | 'B' | 'C' | 'D',
  }));

  return {
    ...question,
    options: remappedOptions,
  };
}

/**
 * Fisher-Yates array shuffle utility.
 */
export function shuffleArray<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

/**
 * Shuffles questions AND their options.
 * When shuffleQuestionsOrder is true (default: true), the questions array itself is shuffled.
 * Options within each question are also shuffled.
 */
export function shuffleQuestionsWithOptions<T extends Question>(
  questions: T[],
  options?: { shuffleQuestionsOrder?: boolean }
): T[] {
  const shouldShuffleOrder = options?.shuffleQuestionsOrder !== false;
  const list = shouldShuffleOrder ? shuffleArray(questions) : [...questions];
  return list.map((q) => shuffleQuestionOptions(q));
}
