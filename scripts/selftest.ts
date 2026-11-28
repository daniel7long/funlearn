// Run: npx tsx scripts/selftest.ts  -- sanity-checks every unit's question pool and every generator.
import data from "../src/data/curriculum.json";
import { buildPool, mulberry32, targetFor } from "../src/lib/questions";
import { GENERATORS } from "../src/lib/generators";
import type { Subject } from "../src/lib/types";

let bad = 0;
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
const used = new Set<string>();
for (const s of data as Subject[]) {
  for (const c of s.chapters) for (const u of c.units) {
    u.gens.forEach((g) => { used.add(g); if (!GENERATORS[g]) fail(`unknown generator ${g} in ${u.id}`); });
    const pool = buildPool(s.id, u, c.units.flatMap((x) => x.points), 12345);
    const t = targetFor(pool.length);
    if (pool.length < t + 2) fail(`${u.id} ${u.title}: pool ${pool.length} < target ${t}+2`);
    for (const q of pool) {
      if (new Set(q.options).size !== q.options.length) fail(`${u.id}: duplicate options in "${q.prompt}"`);
      if (q.options.length < 3 || q.answer < 0) fail(`${u.id}: bad question ${q.prompt}`);
    }
  }
}
console.log("generators defined but unused:", Object.keys(GENERATORS).filter((g) => !used.has(g)));
console.log(bad ? `${bad} problems` : "ALL OK");
