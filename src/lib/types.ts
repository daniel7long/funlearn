export interface Point { t: string; d: string }
export interface StaticMcq { q: string; a: string; w: string[] }
export interface Unit {
  id: string;
  title: string;
  zh: string;
  points: Point[];
  mcq: StaticMcq[];
  gens: string[];
}
export interface Chapter { id: string; title: string; zh: string; units: Unit[] }
export interface Subject { id: string; name: string; tagline: string; icon: string; chapters: Chapter[] }

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  answer: number; // index into options
}

export interface QuestionRecord {
  prompt: string;
  options: string[];
  answer: number;
  chosen: number;
  correct: boolean;
  timeMs: number;
}

export type GameMode = "survival" | "creative";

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
