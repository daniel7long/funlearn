export interface Point { t: string; d: string }
export interface StaticMcq { q: string; a: string; w: string[]; lv?: 1 | 2 | 3 }
export interface Reading { title: string; text: string; qs: StaticMcq[] }
export interface Unit {
  id: string;
  title: string;
  zh: string;
  points: Point[];
  mcq: StaticMcq[];
  gens: string[];
  readings?: Reading[];
  wps?: string[]; // real-life word-problem families (src/lib/wordproblems.ts)
}
export interface Chapter { id: string; title: string; zh: string; units: Unit[] }
export interface Subject { id: string; name: string; tagline: string; icon: string; chapters: Chapter[] }

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  answer: number; // index into options
  kind?: string; // badge shown above the question, e.g. "📖 Reading"
  passage?: string; // short text shown above the question
  passageTitle?: string;
  level?: 1 | 2 | 3; // difficulty: 1 easy, 2 medium, 3 hard (Maths)
}

export interface QuestionRecord {
  prompt: string;
  options: string[];
  answer: number;
  chosen: number;
  correct: boolean;
  timeMs: number;
}

/** "survival" and "creative" are retired modes that may still appear in older saved records. */
export type GameMode = "escape" | "treasure" | "survival" | "creative";
export const MODE_LABEL: Record<GameMode, string> = { escape: "Escape Room", treasure: "Treasure Hunt", survival: "Survival", creative: "Creative" };

export interface Attempt {
  id: string;
  subject: string;
  chapterId: string;
  unitId: string;
  unitTitle: string;
  chapterTitle: string;
  mode: GameMode;
  startedAt: number;
  durationSec: number;
  target: number;
  correct: number;
  total: number;
  accuracy: number; // 0..1
  records: QuestionRecord[];
}

export interface PublicUser { id: string; username: string; name: string }
