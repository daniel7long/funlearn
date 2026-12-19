// Compiles the plain-text lesson files in /content into src/data/curriculum.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "content");

const SUBJECTS = [
  { id: "english", name: "English", tagline: "Words that open doors", icon: "📚", prefix: "english_" },
  { id: "math", name: "Mathematics", tagline: "Numbers, shapes and patterns", icon: "📐", prefix: "math_" },
  { id: "science", name: "Science", tagline: "Explore how the world works", icon: "🔬", prefix: "science_" },
];

const split = (s) => s.split(" | ").map((x) => x.trim());
const out = [];
for (const subj of SUBJECTS) {
  const files = fs.readdirSync(dir).filter((f) => f.startsWith(subj.prefix) && f.endsWith(".txt")).sort();
  const chapters = [];
  let ch = null, unit = null;
  for (const f of files) {
    const lines = fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("@chapter ")) {
        const [id, title, zh] = split(line.slice(9));
        ch = { id, title, zh: zh || "", units: [] };
        chapters.push(ch);
      } else if (line.startsWith("@unit ")) {
        const [title, zh] = split(line.slice(6));
        unit = { id: `${ch.id}-u${ch.units.length + 1}`, title, zh: zh || "", points: [], mcq: [], gens: [] };
        ch.units.push(unit);
      } else if (line.startsWith("= ")) {
        const [t, d] = split(line.slice(2));
        unit.points.push({ t, d });
      } else if (/^\?[123]? /.test(line)) {
        const lv = /^\?([123]) /.exec(line)?.[1];
        const [q, a, ...w] = split(line.slice(line.indexOf(" ") + 1));
        unit.mcq.push({ q, a, w: w.filter(Boolean), ...(lv ? { lv: Number(lv) } : {}) });
      } else if (line.startsWith("@wp ")) {
        unit.wps = line.slice(4).split(",").map((x) => x.trim()).filter(Boolean);
      } else if (line.startsWith("@gen ")) {
        unit.gens.push(line.slice(5).trim());
      } else {
        console.warn("Unrecognised line in", f, ":", line.slice(0, 60));
      }
    }
  }
  out.push({ id: subj.id, name: subj.name, tagline: subj.tagline, icon: subj.icon, chapters });
}

// Short readings: content/readings_<subject>.txt  (@read unit-id | Title, > passage, ? question | right | wrong x3)
for (const subj of out) {
  const f = path.join(dir, `readings_${subj.id}.txt`);
  if (!fs.existsSync(f)) continue;
  const units = new Map(subj.chapters.flatMap((c) => c.units).map((u) => [u.id, u]));
  let cur = null;
  for (const raw of fs.readFileSync(f, "utf8").split(String.fromCharCode(10))) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("@read ")) {
      const [id, title] = split(line.slice(6));
      const u = units.get(id);
      if (!u) { console.warn("  ! reading for unknown unit:", id); cur = null; continue; }
      cur = { title, text: "", qs: [] };
      (u.readings ??= []).push(cur);
    } else if (!cur) {
      console.warn("  ! reading line outside a @read block:", line.slice(0, 50));
    } else if (line.startsWith("> ")) {
      cur.text += (cur.text ? " " : "") + line.slice(2);
    } else if (line.startsWith("? ")) {
      const [q, a, ...w] = split(line.slice(2));
      cur.qs.push({ q, a, w: w.filter(Boolean) });
    } else console.warn("  ! unrecognised reading line:", line.slice(0, 50));
  }
}

// Report
let problems = 0;
for (const s of out) {
  let n = 0;
  for (const c of s.chapters) for (const u of c.units) {
    n++;
    const pool = u.points.length * 2 + u.mcq.length + u.gens.length * 3;
    if (pool < 18) { problems++; console.warn(`  ! small pool (${pool}):`, s.id, c.id, u.title); }
    for (const rd of u.readings ?? []) for (const m of rd.qs) if (m.w.length < 3) { problems++; console.warn("  ! reading Q needs 3 wrong answers:", rd.title, "|", m.q); }
    for (const m of u.mcq) if (m.w.length < 3) { problems++; console.warn("  ! MCQ needs 3 wrong answers:", u.title, "|", m.q); }
  }
  console.log(`${s.name}: ${s.chapters.length} chapters, ${n} units`);
}
fs.mkdirSync(path.join(root, "src", "data"), { recursive: true });
fs.writeFileSync(path.join(root, "src", "data", "curriculum.json"), JSON.stringify(out));
if (problems) console.warn(problems, "content warnings");
