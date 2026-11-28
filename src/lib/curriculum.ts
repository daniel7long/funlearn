import data from "@/data/curriculum.json";
import type { Chapter, Subject, Unit } from "./types";

export const SUBJECTS = data as Subject[];

export function getSubject(id: string): Subject | undefined {
  return SUBJECTS.find((s) => s.id === id);
}

export function findUnit(subjectId: string, unitId: string): { subject: Subject; chapter: Chapter; unit: Unit; index: number; flat: { chapter: Chapter; unit: Unit }[] } | null {
  const subject = getSubject(subjectId);
  if (!subject) return null;
  const flat = subject.chapters.flatMap((chapter) => chapter.units.map((unit) => ({ chapter, unit })));
  const index = flat.findIndex((f) => f.unit.id === unitId);
  if (index < 0) return null;
  return { subject, chapter: flat[index].chapter, unit: flat[index].unit, index, flat };
}

export const countUnits = (s: Subject) => s.chapters.reduce((n, c) => n + c.units.length, 0);
