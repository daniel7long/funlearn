import { GENERATORS, RNG } from "./generators";
import type { Point, Question, Unit } from "./types";

export function mulberry32(seed: number): RNG {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], r: RNG): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function build(id: string, prompt: string, correct: string, wrong: string[], r: RNG): Question | null {
  const uniq = Array.from(new Set(wrong.filter((w) => w && w !== correct))).slice(0, 3);
  if (uniq.length < 2) return null;
  const options = shuffle([correct, ...uniq], r);
  return { id, prompt, options, answer: options.indexOf(correct) };
}

export const WIN_TARGET = 16;

/** Number of correct answers a learner needs to win this unit. */
export function targetFor(poolSize: number): number {
  return Math.max(8, Math.min(WIN_TARGET, poolSize - 2));
}

function templates(subject: string) {
  if (subject === "english")
    return {
      fwd: (t: string) => `What does “${t}” mean?`,
      rev: (d: string) => `Which word or phrase means: “${d}”?`,
    };
  if (subject === "math")
    return {
      fwd: (t: string) => `Which statement is correct for: ${t}?`,
      rev: (d: string) => `Which concept matches this statement? ${d}`,
    };
  return {
    fwd: (t: string) => `What is meant by “${t}”?`,
    rev: (d: string) => `Which term matches this description? ${d}`,
  };
}

/** Build the full question pool for a unit (shuffled). `extra` supplies distractors if the unit is small. */
export function buildPool(subject: string, unit: Unit, extra: Point[], seed: number): Question[] {
  const r = mulberry32(seed);
  const tpl = templates(subject);
  const out: Question[] = [];
  const pts = unit.points;
  const others = (p: Point, key: "t" | "d") => {
    const local = pts.filter((x) => x !== p).map((x) => x[key]);
    const more = shuffle(extra.filter((x) => x.t !== p.t).map((x) => x[key]), r);
    return shuffle(local, r).concat(more.slice(0, 6));
  };
  pts.forEach((p, i) => {
    const q1 = build(`${unit.id}:p${i}f`, tpl.fwd(p.t), p.d, others(p, "d").filter((d) => d !== p.d), r);
    const q2 = build(`${unit.id}:p${i}r`, tpl.rev(p.d), p.t, others(p, "t").filter((t) => t !== p.t), r);
    if (q1) out.push(q1);
    if (q2) out.push(q2);
  });
  unit.mcq.forEach((m, i) => {
    const q = build(`${unit.id}:m${i}`, m.q, m.a, m.w, r);
    if (q) out.push(q);
  });
  unit.gens.forEach((g, gi) => {
    const fn = GENERATORS[g];
    if (!fn) return;
    for (let k = 0; k < 3; k++) {
      const x = fn(r);
      const q = build(`${unit.id}:g${gi}_${k}`, x.prompt, x.correct, x.wrong, r);
      if (q && !out.some((o) => o.prompt === q.prompt)) out.push(q);
    }
  });
  return shuffle(out, r);
}
