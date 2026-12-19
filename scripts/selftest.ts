// Run: npx tsx scripts/selftest.ts  -- sanity-checks every unit's question pool and every generator.
import data from "../src/data/curriculum.json";
import { buildPool, mulberry32, targetFor } from "../src/lib/questions";
import { GENERATORS } from "../src/lib/generators";
import { WORD_PROBLEMS } from "../src/lib/wordproblems";
import type { Subject } from "../src/lib/types";

let bad = 0;
const mix: Record<string, string> = {};
const kinds: Record<string, number> = {};
const fail = (m: string) => { bad++; if (bad < 40) console.log("FAIL", m); };

const rng = mulberry32(42);
for (const name of Object.keys(GENERATORS)) {
  for (let i = 1; i <= 300; i++) {
    const g = GENERATORS[name](rng);
    const opts = [g.correct, ...g.wrong];
    if (/NaN|undefined|Infinity/.test(g.prompt + opts.join("|"))) fail(`${name} seed ${i}: bad text ${g.prompt} ${opts}`);
    const w = new Set(g.wrong.filter((x) => x !== g.correct));
    if (w.size < 2) fail(`${name} seed ${i}: <2 distinct wrong answers: ${g.prompt} -> ${opts}`);
  }
}
const usedWp = new Set<string>();
for (const name of Object.keys(WORD_PROBLEMS)) {
  for (const level of [1, 2, 3] as const) {
    for (let i = 1; i <= 300; i++) {
      let g;
      try { g = WORD_PROBLEMS[name](rng, level); } catch (e) { fail(`${name} L${level}: threw ${e}`); break; }
      const opts = [g.correct, ...g.wrong];
      if (/NaN|undefined|Infinity|null/.test(g.prompt + opts.join("|"))) fail(`${name} L${level}: bad text ${g.prompt} ${opts}`);
      if (new Set(g.wrong.filter((x) => x !== g.correct)).size < 2) fail(`${name} L${level}: <2 distinct wrong: ${g.prompt} -> ${opts}`);
      if (g.wrong.includes(g.correct)) fail(`${name} L${level}: correct also listed as wrong: ${g.prompt}`);
    }
  }
}
const used = new Set<string>();
for (const s of data as Subject[]) {
  for (const c of s.chapters) for (const u of c.units) {
    (u.wps ?? []).forEach((w) => { usedWp.add(w); if (!WORD_PROBLEMS[w]) fail(`unknown word problem ${w} in ${u.id}`); });
    if (s.id === "math") {
      const pool = buildPool("math", u, c.units.flatMap((x) => x.points), 777);
      const levels = pool.map((q) => q.level ?? 0);
      if (levels.some((l, i) => i && l < levels[i - 1])) fail(`${u.id}: not sorted easy to hard`);
      const n = [1, 2, 3].map((l) => levels.filter((x) => x === l).length);
      if (n[0] < 4 || n[1] < 4 || n[2] < 4) fail(`${u.id}: weak level mix ${n}`);
      if (!pool.some((q) => q.kind === "🛒 Real-life problem") && !(u.id.startsWith("m-a5"))) fail(`${u.id}: no word problems`);
      mix[u.id] = n.join("/");
    }
    u.gens.forEach((g) => { used.add(g); if (!GENERATORS[g]) fail(`unknown generator ${g} in ${u.id}`); });
    for (const seed of [12345, 7, 99, 2024]) {
      for (const q of buildPool(s.id, u, c.units.flatMap((x) => x.points), seed)) {
        kinds[q.kind ?? "standard"] = (kinds[q.kind ?? "standard"] ?? 0) + 1;
        const right = q.options[q.answer];
        if (q.kind === "🔀 Word scramble") {
          const letters = q.prompt.split(String.fromCharCode(10))[1].replace(/ /g, "");
          if (letters.toLowerCase().split("").sort().join("") !== right.toLowerCase().split("").sort().join("")) fail(`${u.id}: scramble mismatch ${q.prompt} -> ${right}`);
        }
        if (q.kind === "🔠 Spelling check" && q.options.some((o) => o !== right && o.length < 3)) fail(`${u.id}: odd spelling option`);
        if (q.kind === "📝 Word order" && q.options.filter((o) => o === right).length !== 1) fail(`${u.id}: word order dup`);
      }
    }
    const pool = buildPool(s.id, u, c.units.flatMap((x) => x.points), 12345);
    const t = targetFor(pool.length);
    if (pool.length < t + 2) fail(`${u.id} ${u.title}: pool ${pool.length} < target ${t}+2`);
    for (const q of pool) {
      if (new Set(q.options).size !== q.options.length) fail(`${u.id}: duplicate options in "${q.prompt}"`);
      if (q.options.length < (q.kind === "✅ True or false" ? 2 : 3) || q.answer < 0) fail(`${u.id}: bad question ${q.prompt}`);
    }
  }
}
console.log("question kinds (4 seeds):", kinds);
console.log("easy/medium/hard per maths unit:", JSON.stringify(mix));
console.log("word-problem families unused:", Object.keys(WORD_PROBLEMS).filter((w) => !usedWp.has(w)));
console.log("generators defined but unused:", Object.keys(GENERATORS).filter((g) => !used.has(g)));
console.log(bad ? `${bad} problems` : "ALL OK");
