import { GENERATORS, RNG } from "./generators";
import { WORD_PROBLEMS, type Level } from "./wordproblems";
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


// ---------- English word puzzles (all answered by clicking an option) ----------

/** "A degree" -> "degree", "To enrol" -> "enrol". Returns null if the term is not a plain 1–4 word phrase. */
function cleanTerm(t: string): string | null {
  const c = t.replace(/\(.*?\)/g, "").replace(/,.*$/, "").trim().replace(/^(a|an|the|to)\s+/i, "");
  return /^[A-Za-z]+(?: [A-Za-z]+){0,3}$/.test(c) && c.length >= 4 && c.length <= 24 ? c : null;
}
const oneWord = (c: string) => !c.includes(" ");
const cap = (c: string) => c.charAt(0).toUpperCase() + c.slice(1);

function misspellings(w: string, r: RNG): string[] {
  const out = new Set<string>();
  const vowels = "aeiou";
  for (let i = 1; i < w.length - 1; i++) {
    out.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)); // swap neighbours
    out.add(w.slice(0, i) + w.slice(i + 1)); // drop a letter
    out.add(w.slice(0, i) + w[i] + w.slice(i)); // double a letter
    if (vowels.includes(w[i])) for (const v of vowels) if (v !== w[i]) out.add(w.slice(0, i) + v + w.slice(i + 1));
  }
  out.delete(w);
  return shuffle(Array.from(out), r);
}

function scramble(w: string, r: RNG): string {
  const letters = w.toUpperCase().split("");
  for (let tries = 0; tries < 10; tries++) {
    const s = shuffle(letters, r).join("");
    if (s !== letters.join("")) return s;
  }
  return letters.reverse().join("");
}

function wordPuzzles(unit: Unit, extra: Point[], r: RNG): Question[] {
  const out: Question[] = [];
  const own = unit.points.map((p) => ({ p, c: cleanTerm(p.t) })).filter((x): x is { p: Point; c: string } => !!x.c);
  const pool = own.map((x) => x.c);
  const extraTerms = extra.map((e) => cleanTerm(e.t)).filter((c): c is string => !!c);
  const distract = (c: string, sameWords: boolean) => {
    const n = c.split(" ").length;
    const near = shuffle(pool.filter((x) => x !== c && (!sameWords || x.split(" ").length === n)), r);
    const more = shuffle(extraTerms.filter((x) => x !== c && (!sameWords || x.split(" ").length === n)), r);
    return near.concat(more).map(cap);
  };
  unit.points.forEach((p, i) => {
    const c = cleanTerm(p.t);
    const tag = `${unit.id}:w${i}`;
    // True or false
    const wrongDef = shuffle(unit.points.filter((x) => x !== p).map((x) => x.d).filter((d) => d !== p.d), r)[0];
    if (wrongDef && r() < 0.65) {
      const truth = r() < 0.5;
      const options = ["True", "False"];
      out.push({ id: `${tag}tf`, kind: "✅ True or false", prompt: `True or false?  “${p.t}” → ${truth ? p.d : wrongDef}`, options, answer: truth ? 0 : 1 });
    }
    if (!c) return;
    const hint = `Hint: ${p.d}`;
    const keep = () => r() < 0.65;
    if (oneWord(c) && c.length >= 5 && c.length <= 12 && keep()) {
      const q = build(`${tag}sc`, `Unscramble the letters to make a word:
${scramble(c, r).split("").join(" ")}
${hint}`, cap(c), distract(c, true), r);
      if (q) out.push({ ...q, kind: "🔀 Word scramble" });
    }
    if (oneWord(c) && c.length >= 6 && c.length <= 13 && keep()) {
      const wrong = misspellings(c.toLowerCase(), r).slice(0, 3);
      const q = build(`${tag}sp`, `Which spelling is correct?
${hint}`, c.toLowerCase(), wrong, r);
      if (q) out.push({ ...q, kind: "🔠 Spelling check" });
    }
    if (keep()) {
      const pattern = c.split(" ").map((w) => w[0].toUpperCase() + " " + "_ ".repeat(w.length - 1).trim()).join("    ");
      const q = build(`${tag}pt`, `Which word or phrase fits the gaps?
${pattern.trim()}
${hint}`, cap(c), distract(c, true).concat(distract(c, false)), r);
      if (q) out.push({ ...q, kind: "🔤 Word puzzle" });
    }
    const words = c.toLowerCase().split(" ");
    if (words.length >= 3) {
      const perms = new Set<string>();
      for (let k = 0; k < 40 && perms.size < 3; k++) {
        const w = shuffle(words, r).join(" ");
        if (w !== words.join(" ")) perms.add(w);
      }
      const q = build(`${tag}wo`, `Put the words in the right order.
${hint}`, words.join(" "), Array.from(perms), r);
      if (q) out.push({ ...q, kind: "📝 Word order" });
    }
  });
  return out;
}

function readingQuestions(unit: Unit, r: RNG): Question[] {
  const out: Question[] = [];
  (unit.readings ?? []).forEach((rd, ri) =>
    rd.qs.forEach((m, qi) => {
      const q = build(`${unit.id}:r${ri}_${qi}`, m.q, m.a, m.w, r);
      if (q) out.push({ ...q, kind: "📖 Reading", passage: rd.text, passageTitle: rd.title });
    }),
  );
  return out;
}


// ---------- Maths: difficulty levels, real-life word problems ----------

export const LEVEL_LABEL: Record<Level, string> = { 1: "⭐ Easy", 2: "⭐⭐ Medium", 3: "⭐⭐⭐ Hard" };
const lv = (q: Question | null, kind: string, level: Level): Question | null => (q ? { ...q, kind, level } : null);

/** Real-life word problems for a unit: the first family gets 3 per level, the others 2 per level. */
function wordProblems(unit: Unit, r: RNG): Question[] {
  const out: Question[] = [];
  (unit.wps ?? []).forEach((name, fi) => {
    const fn = WORD_PROBLEMS[name];
    if (!fn) return;
    for (const level of [1, 2, 3] as Level[]) {
      for (let k = 0, made = 0; k < 8 && made < (fi === 0 ? 3 : 2); k++) {
        const x = fn(r, level);
        const q = build(`${unit.id}:${name}${level}_${made}`, x.prompt, x.correct, x.wrong, r);
        if (q && !out.some((o) => o.prompt === q.prompt)) { out.push({ ...q, kind: "🛒 Real-life problem", level }); made++; }
      }
    }
  });
  return out;
}

function trueFalse(unit: Unit, r: RNG, chance: number): Question[] {
  const out: Question[] = [];
  unit.points.forEach((p, i) => {
    const wrongDef = shuffle(unit.points.filter((x) => x !== p).map((x) => x.d).filter((d) => d !== p.d), r)[0];
    if (!wrongDef || r() >= chance) return;
    const truth = r() < 0.5;
    out.push({ id: `${unit.id}:w${i}tf`, kind: "✅ True or false", prompt: `True or false?  “${p.t}” → ${truth ? p.d : wrongDef}`, options: ["True", "False"], answer: truth ? 0 : 1 });
  });
  return out;
}

/** Pick about 30% easy, 40% medium, 30% hard (borrowing from neighbours if one level runs short), then sort easy → hard. */
function byDifficulty(all: Question[], r: RNG, size: number): Question[] {
  const groups: Question[][] = [1, 2, 3].map((l) => shuffle(all.filter((q) => (q.level ?? 2) === l), r));
  const want = [Math.round(size * 0.3), size - 2 * Math.round(size * 0.3), Math.round(size * 0.3)];
  const take = groups.map((g, i) => g.splice(0, want[i]));
  let missing = size - take.reduce((n, t) => n + t.length, 0);
  for (const i of [1, 0, 2]) while (missing > 0 && groups[i].length) { take[i].push(groups[i].shift()!); missing--; }
  return take.flat().sort((a, b) => (a.level ?? 2) - (b.level ?? 2));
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
    const [a1, a2] = subject === "math" ? [lv(q1, "📘 Concept", 1), lv(q2, "📘 Concept", 1)] : [q1, q2];
    if (a1) out.push(a1);
    if (a2) out.push(a2);
  });
  unit.mcq.forEach((m, i) => {
    const q = build(`${unit.id}:m${i}`, m.q, m.a, m.w, r);
    const level = (m.lv ?? 1) as Level;
    const tagged = subject === "math" ? lv(q, level === 1 ? "📘 Concept" : "💡 Think it through", level) : q;
    if (tagged) out.push(tagged);
  });
  unit.gens.forEach((g, gi) => {
    const fn = GENERATORS[g];
    if (!fn) return;
    for (let k = 0; k < 3; k++) {
      const x = fn(r);
      const q = build(`${unit.id}:g${gi}_${k}`, x.prompt, x.correct, x.wrong, r);
      const t = subject === "math" ? lv(q, "🧮 Calculation", 2) : q;
      if (t && !out.some((o) => o.prompt === t.prompt)) out.push(t);
    }
  });
  const readings = readingQuestions(unit, r);
  if (subject === "english") out.push(...wordPuzzles(unit, extra, r));
  if (subject === "math") {
    out.push(...trueFalse(unit, r, 0.5).map((q) => ({ ...q, level: 1 as Level })));
    out.push(...wordProblems(unit, r));
    // About 26 questions per game, in a clear easy → medium → hard order.
    return byDifficulty(out, r, Math.min(out.length, 26));
  }
  const mixed = shuffle(out, r);
  // Spread the reading questions through the early part of the game so learners always meet them.
  readings.forEach((q, j) => mixed.splice(Math.min(mixed.length, 2 + j * 4 + Math.floor(r() * 3)), 0, q));
  return mixed;
}
