// Procedural maths questions. Every generator returns a prompt, the correct answer and plausible wrong answers.
export type RNG = () => number;
export interface Gen { prompt: string; correct: string; wrong: string[] }
type G = (r: RNG) => Gen;

const ri = (r: RNG, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T,>(r: RNG, arr: T[]): T => arr[Math.floor(r() * arr.length)];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const MINUS = "−";
const f = (n: number): string => {
  const v = Math.round(n * 100) / 100;
  return (v < 0 ? MINUS : "") + String(Math.abs(v));
};
const frac = (n: number, d: number): string => {
  const g = gcd(n, d) || 1;
  const a = n / g, b = d / g;
  return b === 1 ? f(a) : `${f(a)}/${b}`;
};
const piFrac = (n: number, d: number): string => {
  const g = gcd(n, d) || 1;
  const a = n / g, b = d / g;
  const num = a === 1 ? "π" : `${a}π`;
  return b === 1 ? num : `${num}/${b}`;
};
const sgn = (n: number, first = false): string => (first ? (n < 0 ? MINUS : "") : n < 0 ? ` ${MINUS} ` : " + ") + Math.abs(n);
const coef = (n: number, v: string, first = false): string => {
  if (n === 0) return "";
  const a = Math.abs(n);
  const body = a === 1 ? v : `${a}${v}`;
  return first ? (n < 0 ? MINUS : "") + body : (n < 0 ? ` ${MINUS} ` : " + ") + body;
};
// a x² + b x + c as text
const poly = (a: number, b: number, c: number): string => {
  let s = coef(a, "x²", true);
  s += b ? coef(b, "x", !s) : "";
  if (c || !s) s += s ? sgn(c) : (c < 0 ? MINUS : "") + Math.abs(c);
  return s;
};
const TRIPLES: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
const mk = (prompt: string, correct: string, wrong: (string | number)[]): Gen => {
  const out = Array.from(new Set(wrong.map(String).filter((w) => w !== correct)));
  // top up with numeric look-alikes if there are not enough distinct wrong answers
  const m = /^(−?\d+(?:\.\d+)?)(.*)$/.exec(correct);
  if (m && out.length < 3) {
    const base = (m[1].startsWith("−") ? -1 : 1) * parseFloat(m[1].replace("−", ""));
    for (const v of [base + 1, base - 1, base + 2, base * 2, base / 2, base + 3, -base]) {
      const cand = f(v) + m[2];
      if (cand !== correct && !out.includes(cand) && out.length < 3) out.push(cand);
    }
  }
  return { prompt, correct, wrong: out };
};

export const GENERATORS: Record<string, G> = {
  // ---------- special parallelograms ----------
  rhombus_area(r) {
    const d1 = 2 * ri(r, 2, 8), d2 = 2 * ri(r, 2, 10), s = (d1 * d2) / 2;
    return mk(`The diagonals of a rhombus are ${d1} cm and ${d2} cm. What is its area?`, `${s} cm²`, [`${d1 * d2} cm²`, `${d1 + d2} cm²`, `${s * 2 + d1} cm²`]);
  },
  rhombus_side(r) {
    const [a, b, c] = pick(r, TRIPLES), k = ri(r, 1, 2);
    return mk(`A rhombus has diagonals of ${2 * a * k} cm and ${2 * b * k} cm. How long is each side?`, `${c * k} cm`, [`${(a + b) * k} cm`, `${2 * c * k} cm`, `${c * k + 2} cm`]);
  },
  rhombus_perimeter(r) {
    const s = ri(r, 3, 15);
    return mk(`Each side of a rhombus is ${s} cm. What is its perimeter?`, `${4 * s} cm`, [`${2 * s} cm`, `${s * s} cm`, `${3 * s} cm`]);
  },
  rect_diag(r) {
    const [a, b, c] = pick(r, TRIPLES);
    return mk(`A rectangle is ${a} cm by ${b} cm. How long is its diagonal?`, `${c} cm`, [`${a + b} cm`, `${c + 1} cm`, `${a * b} cm`]);
  },
  rect_median(r) {
    const h = 2 * ri(r, 3, 12);
    return mk(`In a right triangle the hypotenuse is ${h} cm. How long is the median to the hypotenuse?`, `${h / 2} cm`, [`${h} cm`, `${h / 4} cm`, `${h * 2} cm`]);
  },
  rect_perimeter(r) {
    const l = ri(r, 6, 15), w = ri(r, 2, 5);
    return mk(`A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter?`, `${2 * (l + w)} cm`, [`${l * w} cm`, `${l + w} cm`, `${2 * l * w} cm`]);
  },
  square_diag(r) {
    const a = ri(r, 2, 9);
    return mk(`A square has side ${a} cm. What is the length of its diagonal?`, `${a}√2 cm`, [`${2 * a} cm`, `${a * a} cm`, `${a}√3 cm`]);
  },
  square_area_diag(r) {
    const d = 2 * ri(r, 2, 8);
    return mk(`The diagonal of a square is ${d} cm. What is its area?`, `${(d * d) / 2} cm²`, [`${d * d} cm²`, `${(d * d) / 4} cm²`, `${2 * d} cm²`]);
  },

  // ---------- quadratic equations ----------
  quad_check_root(r) {
    const p = ri(r, 1, 6), q = pick(r, [-1, -2, -3, 2, 4, 5]);
    const eq = `x² ${sgn(-(p + q))}x ${sgn(p * q)} = 0`.replace("x² + ", "x² + ").replace(/\+ -/g, MINUS);
    const bad = [-p, p + 1, p - 1, p + q].filter((v) => v !== p && v !== q);
    return mk(`Which number is a root of ${poly(1, -(p + q), p * q)} = 0?`, f(p), bad.slice(0, 3).map(f).concat([f(p * q + 7), f(p + 9)]));
  },
  quad_coeffs(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 9), c = ri(r, 1, 9);
    return mk(`Write ${a}x² = ${b}x + ${c} in general form ax² + bx + c = 0. What is the linear coefficient b?`, f(-b), [f(b), f(c), f(-c), f(a), f(b + 1)]);
  },
  quad_complete_k(r) {
    const m = ri(r, 1, 5), n = ri(r, 1, 9);
    return mk(`Complete the square: x² + ${2 * m}x = ${n} becomes (x + ${m})² = ?`, f(n + m * m), [f(n + m), f(n), f(n + 2 * m)]);
  },
  quad_roots(r) {
    const p = ri(r, -6, 6) || 2, q = ri(r, -6, 6) || -3;
    const lo = Math.min(p, q), hi = Math.max(p, q);
    const eq = poly(1, -(p + q), p * q);
    const w = [`${f(-hi)}, ${f(-lo)}`, `${f(lo)}, ${f(-hi)}`, `${f(-lo)}, ${f(hi)}`].filter((s) => s !== `${f(lo)}, ${f(hi)}`);
    return mk(`Solve ${eq} = 0. The roots are:`, p === q ? `${f(p)} (repeated)` : `${f(lo)}, ${f(hi)}`, p === q ? [`${f(-p)} (repeated)`, `${f(p)} and ${f(-p)}`, f(p * p)] : w.concat([`${f(lo + 1)}, ${f(hi + 1)}`]));
  },
  quad_sqrt_method(r) {
    const m = ri(r, 2, 12);
    return mk(`Solve x² = ${m * m}.`, `x = ±${m}`, [`x = ${m}`, `x = ±${m * m}`, `x = ${m * m}`]);
  },
  quad_disc(r) {
    const a = ri(r, 1, 3), b = ri(r, -6, 6), c = ri(r, -5, 5) || 1;
    const d = b * b - 4 * a * c;
    return mk(`Find the discriminant of ${poly(a, b, c)} = 0.`, f(d), [f(b * b + 4 * a * c), f(4 * a * c - b * b), f(b * b - 2 * a * c)]);
  },
  quad_count_roots(r) {
    const a = ri(r, 1, 2), b = ri(r, -6, 6), c = ri(r, -4, 6);
    const d = b * b - 4 * a * c;
    const all = ["two distinct real roots", "two equal real roots", "no real roots"];
    const ans = d > 0 ? 0 : d === 0 ? 1 : 2;
    return mk(`How many real roots does ${poly(a, b, c)} = 0 have?`, all[ans], all.filter((_, i) => i !== ans));
  },
  quad_formula_root(r) {
    const p = ri(r, -5, 5), q = ri(r, 1, 6) + (ri(r, 0, 1) ? 7 : 0) * 0;
    const b = -(p + q), c = p * q;
    const big = Math.max(p, q);
    return mk(`Using the quadratic formula, the larger root of ${poly(1, b, c)} = 0 is:`, f(big), [f(Math.min(p, q)), f(-big), f(p + q)]);
  },
  quad_common_factor(r) {
    const k = ri(r, 2, 9);
    return mk(`Solve x² ${MINUS} ${k}x = 0 by factorising.`, `x = 0 or x = ${k}`, [`x = ${k} only`, `x = 0 only`, `x = ${MINUS}${k} or x = 0`]);
  },
  quad_vieta_sum(r) {
    const a = ri(r, 1, 3), p = ri(r, -4, 6), q = ri(r, -4, 6);
    return mk(`The roots of ${poly(a, -a * (p + q), a * p * q)} = 0 are x₁ and x₂. What is x₁ + x₂?`, f(p + q), [f(-(p + q)), f(p * q), f(a * (p + q)), f(p + q + 1)]);
  },
  quad_vieta_prod(r) {
    const a = ri(r, 1, 3), p = ri(r, -4, 6) || 3, q = ri(r, 2, 6);
    return mk(`The roots of ${poly(a, -a * (p + q), a * p * q)} = 0 are x₁ and x₂. What is x₁ · x₂?`, f(p * q), [f(-p * q), f(p + q), f(a * p * q)]);
  },
  quad_vieta_square(r) {
    const p = ri(r, 1, 6), q = ri(r, 1, 6);
    const s = p + q, pr = p * q;
    return mk(`x₁ and x₂ are the roots of x² ${MINUS} ${s}x + ${pr} = 0. What is x₁² + x₂²?`, f(p * p + q * q), [f(s * s), f(s * s + 2 * pr), f(s * s - pr)]);
  },
  quad_growth(r) {
    const rate = pick(r, [10, 20, 50]), a = ri(r, 1, 5) * 100;
    const b = a * (1 + rate / 100) ** 2;
    return mk(`A shop's sales grow by the same percentage each month. They were ${a} in month 1 and ${f(b)} in month 3. What is the monthly growth rate?`, `${rate}%`, [`${f((b / a - 1) * 50)}%`, `${f((b / a - 1) * 100)}%`, `${rate + 10}%`]);
  },
  quad_consecutive(r) {
    const n = ri(r, 3, 14);
    return mk(`The product of two consecutive positive integers is ${n * (n + 1)}. What is the smaller integer?`, f(n), [f(n + 1), f(n - 1), f(n + 2)]);
  },
  quad_rect_word(r) {
    const w = ri(r, 2, 9), k = ri(r, 1, 5);
    return mk(`A rectangle is ${k} cm longer than it is wide, and its area is ${w * (w + k)} cm². What is its width?`, `${w} cm`, [`${w + k} cm`, `${w - 1} cm`, `${k} cm`]);
  },

  // ---------- probability ----------
  prob_balls(r) {
    const a = ri(r, 2, 8), b = ri(r, 2, 8), c = ri(r, 1, 6), t = a + b + c;
    return mk(`A bag holds ${a} red, ${b} blue and ${c} green balls. One ball is drawn at random. What is P(red)?`, frac(a, t), [frac(a, b + c + 1), frac(b, t), frac(a + 1, t + 1)]);
  },
  prob_coins(r) {
    const v = pick(r, [0, 1, 2]);
    if (v === 0) return mk("Two fair coins are tossed. What is the probability of exactly one head?", "1/2", ["1/4", "1/3", "3/4"]);
    if (v === 1) return mk("Three fair coins are tossed. What is the probability that all three show heads?", "1/8", ["1/3", "1/6", "3/8"]);
    return mk("Three fair coins are tossed. What is the probability of at least one head?", "7/8", ["1/8", "3/4", "1/2"]);
  },
  prob_dice_sum(r) {
    const s = ri(r, 2, 12), w = 6 - Math.abs(7 - s);
    const wr = [frac(w + 1, 36), frac(Math.max(w - 1, 1), 36), "1/6", frac(1, 12)].filter((x) => x !== frac(w, 36));
    return mk(`Two fair dice are rolled. What is the probability that the sum is ${s}?`, frac(w, 36), wr);
  },
  prob_complement(r) {
    const p = ri(r, 1, 18) * 5 / 100;
    return mk(`P(A) = ${p.toFixed(2).replace(/0$/, "")}. What is the probability that A does NOT happen?`, f(1 - p), [f(p), f(1 + p), f(1 / p)]);
  },
  prob_freq(r) {
    const n = pick(r, [100, 200, 400, 500]), k = Math.round(n * (ri(r, 8, 45) / 100));
    return mk(`In ${n} trials an event happened ${k} times. What is the estimated probability?`, f(k / n), [f(k / (n - k)), f(k / 100), f((n - k) / n)]);
  },
  prob_estimate_count(r) {
    const n = pick(r, [200, 300, 400, 500]), p = pick(r, [20, 30, 40, 25]);
    return mk(`A bag contains ${n} sweets. In many random draws about ${p}% were orange. Estimate how many orange sweets are in the bag.`, f((n * p) / 100), [f(n - (n * p) / 100), f(p), f((n / p) * 10)]);
  },
  prob_area(r) {
    const t = pick(r, [20, 24, 30, 36]), s = ri(r, 2, 4) * 2;
    return mk(`A board has area ${t} cm². A shaded region has area ${s} cm². A dart lands at random on the board. What is P(shaded)?`, frac(s, t), [frac(t, s), frac(t - s, t), frac(s, t + s)]);
  },

  // ---------- similarity ----------
  prop_segment(r) {
    const a = ri(r, 2, 6), m = ri(r, 2, 5), c = ri(r, 2, 9);
    return mk(`If ${a} : ${a * m} = ${c} : x, find x.`, f(c * m), [f(c + a * m - a), f(c * a), f(a * m)]);
  },
  prop_mean(r) {
    const b = ri(r, 2, 10), divs = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12].filter((d) => (b * b) % d === 0 && d < b);
    const a = pick(r, divs.length ? divs : [1]), c = (b * b) / a;
    return mk(`What is the mean proportional of ${a} and ${c}?`, f(b), [f((a + c) / 2), f(a * c), f(a + c)]);
  },
  prop_scale(r) {
    const n = pick(r, [10000, 25000, 50000, 100000]), l = ri(r, 2, 9);
    const m = (l * n) / 100;
    return mk(`On a map with scale 1 : ${n}, two towns are ${l} cm apart. What is the real distance in metres?`, `${m} m`, [`${l * n} m`, `${m / 10} m`, `${m * 10} m`]);
  },
  parallel_prop(r) {
    const a = ri(r, 2, 6), m = ri(r, 2, 4), c = ri(r, 2, 8);
    return mk(`In △ABC, DE ∥ BC with D on AB and E on AC. AD = ${a}, DB = ${a * m}, AE = ${c}. Find EC.`, f(c * m), [f(c + m), f(c * a), f(c + a * m)]);
  },
  midline(r) {
    const bc = 2 * ri(r, 3, 12);
    return mk(`D and E are the midpoints of AB and AC in △ABC, and BC = ${bc} cm. How long is DE?`, `${bc / 2} cm`, [`${bc} cm`, `${bc * 2} cm`, `${bc / 3} cm`]);
  },
  angle_bisector(r) {
    const m = ri(r, 1, 3), n = m + ri(r, 1, 3), k = ri(r, 1, 3), j = ri(r, 1, 3);
    return mk(`In △ABC, AB = ${m * k}, AC = ${n * k} and BC = ${(m + n) * j}. The bisector of ∠A meets BC at D. Find BD.`, f(m * j), [f(n * j), f(((m + n) * j) / 2), f(m * k)]);
  },
  sim_scale_side(r) {
    const p = ri(r, 3, 6), q = ri(r, 1, p - 1), k = ri(r, 2, 4);
    return mk(`△ABC ∽ △DEF with AB : DE = ${p} : ${q}. If AB = ${p * k} cm, find DE.`, `${q * k} cm`, [`${p * k + q} cm`, `${(p * p * k) / q} cm`, `${p * k - q} cm`]);
  },
  sim_perimeter(r) {
    const m = ri(r, 2, 5), n = m + ri(r, 1, 3), k = ri(r, 2, 6);
    return mk(`Two similar triangles have a similarity ratio of ${m} : ${n}. The smaller has perimeter ${m * k} cm. What is the perimeter of the larger?`, `${n * k} cm`, [`${(n * n * k) / m} cm`, `${m * k + n - m} cm`, `${m * m * k} cm`]);
  },
  sim_area_ratio(r) {
    const m = ri(r, 1, 4), n = m + ri(r, 1, 3);
    return mk(`Two similar polygons have similarity ratio ${m} : ${n}. What is the ratio of their areas?`, `${m * m} : ${n * n}`, [`${m} : ${n}`, `${m ** 3} : ${n ** 3}`, `${m * m} : ${n}`]);
  },
  sim_aa_angle(r) {
    const x = ri(r, 30, 70), y = ri(r, 35, 75);
    return mk(`In △ABC and △DEF, ∠A = ∠D = ${x}° and ∠B = ∠E = ${y}°. What is ∠F?`, `${180 - x - y}°`, [`${180 - x}°`, `${x + y}°`, `${180 - y}°`]);
  },
  sim_find_side(r) {
    const a = ri(r, 2, 6), m = ri(r, 2, 4), b = ri(r, 3, 9);
    return mk(`△ABC ∽ △DEF. AB = ${a}, BC = ${b}, DE = ${a * m}. Find EF.`, f(b * m), [f(b + a * m - a), f(b * a), f((a * m * a) / b)]);
  },
  sim_shadow(r) {
    const h0 = pick(r, [1.5, 1.6, 1.8, 2]), s0 = pick(r, [1, 2, 4]), k = ri(r, 3, 9);
    return mk(`A ${h0} m tall person casts a ${s0} m shadow. At the same moment a tree casts a ${s0 * k} m shadow. How tall is the tree?`, `${f(h0 * k)} m`, [`${f(h0 + s0 * k - s0)} m`, `${f(h0 * s0 * k)} m`, `${f(k)} m`]);
  },
  sim_mirror(r) {
    const h = pick(r, [1.5, 1.6, 1.8]), d = ri(r, 2, 4), k = ri(r, 3, 8);
    return mk(`A mirror is placed on the ground. A person with eye height ${h} m stands ${d} m from it and sees the top of a tree in it. The tree's base is ${d * k} m from the mirror. How tall is the tree?`, `${f(h * k)} m`, [`${f(h + d * k - d)} m`, `${f(h * d * k)} m`, `${f(h / k)} m`]);
  },
  sim_altitude(r) {
    const m = ri(r, 1, 3), n = ri(r, 1, 3), k = ri(r, 1, 4);
    const p = k * m * m, q = k * n * n;
    return mk(`The altitude to the hypotenuse of a right triangle divides it into segments ${p} and ${q}. How long is the altitude?`, f(k * m * n), [f((p + q) / 2), f(p + q), f(p * q)]);
  },
  homothety(r) {
    const k = pick(r, [2, 3, -2, 0.5]), x = 2 * ri(r, 1, 4), y = 2 * ri(r, -4, 4) || 4;
    const P = (a: number, b: number) => `(${f(a)}, ${f(b)})`;
    return mk(`A homothety with centre at the origin and scale factor ${f(k)} maps A(${f(x)}, ${f(y)}) to A′. Find A′.`, P(k * x, k * y), [P(x + k, y + k), P(-k * x, k * y), P(x / k, y / k)]);
  },

  // ---------- inverse proportion ----------
  inv_k(r) {
    const a = ri(r, 1, 8), b = ri(r, 2, 9), s = pick(r, [1, -1]);
    return mk(`The point (${f(a * s)}, ${f(b * s)}) lies on y = k/x. What is k?`, f(a * b), [f(a + b), f(b - a), f(-a * b)]);
  },
  inv_val(r) {
    const x = ri(r, 2, 6), y = ri(r, 2, 8), k = x * y, x2 = pick(r, [1, 2, 3, 4, 6, 12].filter((d) => k % d === 0 && d !== x));
    return mk(`y is inversely proportional to x. When x = ${x}, y = ${y}. Find y when x = ${x2}.`, f(k / x2), [f(y * x2), f(y + x2 - x), f(y * x / x2 + 1)]);
  },
  inv_point_on(r) {
    const k = pick(r, [12, 18, 20, 24, 30]), divs = [1, 2, 3, 4, 5, 6].filter((d) => k % d === 0), a = pick(r, divs), b = k / a;
    const cands: [number, number][] = [[a + 1, b], [a, b + 1], [a - 1 || 7, b - 1 || 5], [a + 2, b + 2]];
    const wrong = cands.filter(([x, y]) => x * y !== k).slice(0, 3).map(([x, y]) => `(${x}, ${y})`);
    return mk(`Which point lies on the graph of y = ${k}/x?`, `(${a}, ${b})`, wrong);
  },
  inv_quadrant(r) {
    const k = pick(r, [2, 3, 6, 8, 10]) * pick(r, [1, -1]);
    const all = ["quadrants I and III", "quadrants II and IV", "quadrants I and II", "quadrants III and IV"];
    const ans = k > 0 ? 0 : 1;
    return mk(`In which quadrants is the graph of y = ${f(k)}/x?`, all[ans], all.filter((_, i) => i !== ans));
  },
  inv_triangle_area(r) {
    const k = ri(r, 2, 12) * 2 * pick(r, [1, -1]);
    return mk(`P is on y = ${f(k)}/x. PA is perpendicular to the x-axis at A, and O is the origin. What is the area of △POA?`, f(Math.abs(k) / 2), [f(Math.abs(k)), f(Math.abs(k) / 4), f(Math.abs(k) * 2)]);
  },
  inv_compare(r) {
    const k = ri(r, 2, 9) * pick(r, [1, -1]), x1 = ri(r, 1, 3), x2 = x1 + ri(r, 1, 4);
    const all = ["y₁ > y₂", "y₁ < y₂", "y₁ = y₂", "cannot be decided"];
    const ans = k > 0 ? 0 : 1;
    return mk(`A(${x1}, y₁) and B(${x2}, y₂) lie on y = ${f(k)}/x. Compare y₁ and y₂.`, all[ans], all.filter((_, i) => i !== ans));
  },
  inv_apply(r) {
    const w = pick(r, [6, 8, 10, 12]), d = pick(r, [10, 12, 15]), t = w * d, w2 = pick(r, [15, 20, 24, 30].filter((x) => t % x === 0).concat([t / 2]));
    return mk(`${w} workers can finish a job in ${d} days. How many days will ${w2} workers take (same pace)?`, f(t / w2), [f((d * w2) / w), f(d - (w2 - w)), f(t)]);
  },

  // ---------- right-triangle trigonometry ----------
  trig_ratio(r) {
    const [o, a, h] = pick(r, TRIPLES), which = pick(r, ["sin", "cos", "tan"]);
    const val = which === "sin" ? frac(o, h) : which === "cos" ? frac(a, h) : frac(o, a);
    const pool = [frac(o, h), frac(a, h), frac(o, a), frac(a, o), frac(h, o), frac(h, a)].filter((x) => x !== val);
    return mk(`In △ABC, ∠C = 90°, BC = ${o}, AC = ${a} and AB = ${h}. What is ${which} A?`, val, Array.from(new Set(pool)).slice(0, 4));
  },
  trig_side(r) {
    const k = ri(r, 2, 6), v = r();
    if (v < 0.25) return mk(`In a right triangle ∠A = 30° and the hypotenuse is ${2 * k} cm. How long is the side opposite ∠A?`, `${k} cm`, [`${2 * k} cm`, `${k}√3 cm`, `${k}√2 cm`]);
    if (v < 0.5) return mk(`In a right triangle ∠A = 60° and the hypotenuse is ${2 * k} cm. How long is the side adjacent to ∠A?`, `${k} cm`, [`${k}√3 cm`, `${2 * k} cm`, `${k}√2 cm`]);
    if (v < 0.75) return mk(`In a right triangle ∠A = 45° and the hypotenuse is ${2 * k} cm. How long is the side opposite ∠A?`, `${k}√2 cm`, [`${k} cm`, `${2 * k} cm`, `${k}√3 cm`]);
    return mk(`In a right triangle ∠A = 60° and the adjacent side is ${k} cm. How long is the opposite side?`, `${k}√3 cm`, [`${k} cm`, `${2 * k} cm`, `${k}√2 cm`]);
  },
  trig_special(r) {
    const fn = pick(r, ["sin", "cos", "tan"]), ang = pick(r, [30, 45, 60]);
    const T: Record<string, Record<number, string>> = {
      sin: { 30: "1/2", 45: "√2/2", 60: "√3/2" },
      cos: { 30: "√3/2", 45: "√2/2", 60: "1/2" },
      tan: { 30: "√3/3", 45: "1", 60: "√3" },
    };
    const val = T[fn][ang];
    const pool = ["1/2", "√2/2", "√3/2", "√3/3", "1", "√3"].filter((x) => x !== val);
    return mk(`What is the value of ${fn} ${ang}°?`, val, pool.slice(0, 3).sort(() => r() - 0.5));
  },
  trig_angle(r) {
    const [fn, v, ang] = pick(r, [["sin", "1/2", 30], ["sin", "√3/2", 60], ["cos", "√2/2", 45], ["cos", "1/2", 60], ["tan", "1", 45], ["tan", "√3", 60], ["tan", "√3/3", 30], ["cos", "√3/2", 30]] as [string, string, number][]);
    return mk(`A is an acute angle and ${fn} A = ${v}. Find A.`, `${ang}°`, [30, 45, 60, 90].filter((x) => x !== ang).slice(0, 3).map((x) => `${x}°`));
  },
  trig_compare(r) {
    const fn = pick(r, ["sin", "cos"]), a = [ri(r, 5, 25), ri(r, 30, 55), ri(r, 60, 85)];
    const big = fn === "sin" ? a[2] : a[0];
    const names = a.map((x) => `${fn} ${x}°`);
    return mk(`Which is the largest: ${names.sort(() => r() - 0.5).join(", ")}?`, `${fn} ${big}°`, a.filter((x) => x !== big).map((x) => `${fn} ${x}°`).concat(["they are all equal"]));
  },
  trig_pyth(r) {
    const [a, b, c] = pick(r, TRIPLES), k = ri(r, 1, 2);
    return mk(`A right triangle has hypotenuse ${c * k} and one leg ${a * k}. What is the other leg?`, f(b * k), [f(c * k - a * k), f(a * k + b * k), f(b * k + 1)]);
  },
  trig_height(r) {
    const d = ri(r, 10, 40), v = pick(r, [0, 1, 2, 3]);
    if (v === 0) return mk(`From a point ${d} m from the base of a tower, the angle of elevation of the top is 45°. How tall is the tower?`, `${d} m`, [`${d}√3 m`, `${2 * d} m`, `${d}√2 m`]);
    if (v === 1) return mk(`From a point ${d} m from the base of a tower, the angle of elevation of the top is 60°. How tall is the tower?`, `${d}√3 m`, [`${d} m`, `${d}√3/3 m`, `${2 * d} m`]);
    if (v === 2) return mk(`From a point ${d * 3} m from the base of a tower, the angle of elevation of the top is 30°. How tall is the tower?`, `${d}√3 m`, [`${d * 3} m`, `${d} m`, `${d * 3}√3 m`]);
    const e = pick(r, [1.5, 1.6, 1.7]);
    return mk(`A student whose eyes are ${e} m above the ground stands ${d} m from a tree and sees the top at an angle of elevation of 45°. How tall is the tree?`, `${f(d + e)} m`, [`${d} m`, `${f(d - e)} m`, `${f(d + 2 * e)} m`]);
  },
  trig_slope(r) {
    const m = ri(r, 2, 5), h = ri(r, 2, 9);
    return mk(`A slope has gradient i = 1 : ${m}. It rises ${h} m. What is the horizontal distance?`, `${h * m} m`, [`${f(h / m)} m`, `${h + m} m`, `${h * m * m} m`]);
  },

  // ---------- quadratic functions ----------
  qf_value(r) {
    const a = pick(r, [1, 2, -1, -2]), b = ri(r, -4, 4), c = ri(r, -5, 5), t = ri(r, -3, 3) || 2;
    const v = a * t * t + b * t + c;
    return mk(`For y = ${poly(a, b, c)}, find y when x = ${f(t)}.`, f(v), [f(a * t + b * t + c), f(a * t * t + b * t - c), f(a * 2 * t + b * t + c), f(-v)]);
  },
  qf_yint(r) {
    const a = pick(r, [1, 2, -1, 3]), b = ri(r, -5, 5), c = ri(r, 1, 8) * pick(r, [1, -1]);
    return mk(`What is the y-intercept of y = ${poly(a, b, c)}?`, f(c), [f(-c), f(a), f(b)]);
  },
  qf_dir(r) {
    const a = pick(r, [1, 2, 3, -1, -2, -3]), b = ri(r, -4, 4), c = ri(r, -4, 4);
    const all = ["opens upward, has a minimum", "opens downward, has a maximum", "opens upward, has a maximum", "opens downward, has a minimum"];
    const ans = a > 0 ? 0 : 1;
    return mk(`The graph of y = ${poly(a, b, c)}:`, all[ans], all.filter((_, i) => i !== ans));
  },
  qf_vertex(r) {
    const a = pick(r, [1, 2, -1, -2, 3]), h = ri(r, -5, 5) || 2, k = ri(r, -6, 6) || 3;
    const inner = h === 0 ? "x" : h > 0 ? `(x ${MINUS} ${h})` : `(x + ${-h})`;
    const eq = `y = ${a === 1 ? "" : a === -1 ? MINUS : a}${inner}²${sgn(k)}`;
    const P = (x: number, y: number) => `(${f(x)}, ${f(y)})`;
    return mk(`What is the vertex of ${eq}?`, P(h, k), [P(-h, k), P(h, -k), P(k, h)].filter((s) => s !== P(h, k)));
  },
  qf_axis(r) {
    const a = pick(r, [1, 2, -1]), t = ri(r, -4, 5) || 2, b = -2 * a * t, c = ri(r, -3, 5);
    return mk(`What is the axis of symmetry of y = ${poly(a, b, c)}?`, `x = ${f(t)}`, [`x = ${f(-t)}`, `x = ${f(b)}`, `x = ${f(2 * t)}`]);
  },
  qf_shift(r) {
    const h = ri(r, -4, 4) || 2, k = ri(r, -4, 4) || 3;
    const dir = (h > 0 ? `${h} right` : `${-h} left`) + " and " + (k > 0 ? `${k} up` : `${-k} down`);
    const eq = (hh: number, kk: number) => `y = (x ${hh > 0 ? MINUS : "+"} ${Math.abs(hh)})²${kk >= 0 ? " + " : ` ${MINUS} `}${Math.abs(kk)}`;
    return mk(`The graph of y = x² is shifted ${dir}. What is the new equation?`, eq(h, k), [eq(-h, k), eq(h, -k), eq(-h, -k)]);
  },
  qf_from_vertex(r) {
    const a = pick(r, [1, 2, -1, -2, 3]), h = ri(r, -3, 3), k = ri(r, -4, 4), d = pick(r, [1, 2]);
    const x0 = h + d, y0 = a * d * d + k;
    return mk(`A parabola has vertex (${f(h)}, ${f(k)}) and passes through (${f(x0)}, ${f(y0)}). Find a in y = a(x ${MINUS} h)² + k.`, f(a), [f(-a), f(a * 2), f(a + 1)].filter((x) => x !== f(a)));
  },
  qf_roots(r) {
    const p = ri(r, -4, 4), q = ri(r, 1, 6), lo = Math.min(p, q), hi = Math.max(p, q);
    if (p === q) return mk(`Where does y = ${poly(1, -2 * p, p * p)} meet the x-axis?`, `x = ${f(p)} only`, [`x = ${f(-p)} only`, `at two different points`, `nowhere`]);
    return mk(`Where does y = ${poly(1, -(p + q), p * q)} cross the x-axis?`, `x = ${f(lo)} and x = ${f(hi)}`, [`x = ${f(-lo)} and x = ${f(-hi)}`, `x = ${f(lo)} and x = ${f(-hi)}`, `x = ${f(p * q)} only`]);
  },
  qf_maxprofit(r) {
    const h = ri(r, 2, 9), c = ri(r, 1, 20) * pick(r, [1, -1]);
    return mk(`A profit model is P = ${MINUS}x² + ${2 * h}x ${c < 0 ? MINUS : "+"} ${Math.abs(c)}. What is the maximum profit?`, f(h * h + c), [f(h), f(h * h - c), f(c)]);
  },
  qf_maxheight(r) {
    const v = pick(r, [10, 20, 30, 40]);
    const t = v / 10, H = (v * v) / 20;
    return pick(r, [0, 1]) ? mk(`A ball's height is h = ${MINUS}5t² + ${v}t metres. When is the ball highest?`, `t = ${f(t)} s`, [`t = ${f(v / 5)} s`, `t = ${f(v)} s`, `t = ${f(v / 20)} s`])
      : mk(`A ball's height is h = ${MINUS}5t² + ${v}t metres. What is its maximum height?`, `${f(H)} m`, [`${f(t)} m`, `${f(v)} m`, `${f(2 * H)} m`]);
  },
  qf_intersections(r) {
    const b = ri(r, -6, 6), c = ri(r, -4, 9), d = b * b - 4 * c;
    const ans = d > 0 ? "2" : d === 0 ? "1" : "0";
    return mk(`How many times does y = ${poly(1, b, c)} meet the x-axis?`, ans, ["0", "1", "2", "3"].filter((x) => x !== ans));
  },

  // ---------- circles ----------
  circ_circumference(r) {
    const rad = ri(r, 2, 15);
    return mk(`A circle has radius ${rad} cm. What is its circumference?`, `${2 * rad}π cm`, [`${rad}π cm`, `${rad * rad}π cm`, `${4 * rad}π cm`]);
  },
  circ_area(r) {
    const rad = ri(r, 2, 12);
    return mk(`A circle has radius ${rad} cm. What is its area?`, `${rad * rad}π cm²`, [`${2 * rad}π cm²`, `${rad}π cm²`, `${rad * rad * 2}π cm²`]);
  },
  circ_diameter(r) {
    const rad = ri(r, 2, 15);
    return mk(`A circle has circumference ${2 * rad}π cm. What is its diameter?`, `${2 * rad} cm`, [`${rad} cm`, `${4 * rad} cm`, `${rad * rad} cm`]);
  },
  circ_arc_angle(r) {
    const x = ri(r, 3, 17) * 10;
    return mk(`In one circle, chords AB and CD are equal and ∠AOB = ${x}°. What is ∠COD?`, `${x}°`, [`${x / 2}°`, `${2 * x}°`, `${180 - x}°`]);
  },
  circ_arc(r) {
    const n = pick(r, [30, 60, 90, 120, 180]), rad = ri(r, 3, 12);
    const c = piFrac(n * rad, 180);
    return mk(`What is the length of an arc with central angle ${n}° in a circle of radius ${rad}?`, c, [piFrac(n * rad, 360), piFrac(n * rad * rad, 360), piFrac(n * rad, 90)].filter((x) => x !== c));
  },
  circ_sector(r) {
    const n = pick(r, [60, 90, 120, 180]), rad = ri(r, 2, 9);
    const c = piFrac(n * rad * rad, 360);
    return mk(`What is the area of a sector with central angle ${n}° in a circle of radius ${rad}?`, c, [piFrac(n * rad, 180), piFrac(n * rad * rad, 180), piFrac(n * rad * rad, 720)].filter((x) => x !== c));
  },
  circ_chord(r) {
    const [d, half, rad] = pick(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [4, 3, 5]]);
    return mk(`A chord is ${d} cm from the centre of a circle of radius ${rad} cm. How long is the chord?`, `${2 * half} cm`, [`${half} cm`, `${rad + d} cm`, `${2 * (rad - d)} cm`]);
  },
  circ_sagitta(r) {
    const [d, , rad] = pick(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [4, 3, 5]]);
    return mk(`A chord is ${d} cm from the centre of a circle of radius ${rad} cm. How far is the chord from the highest point of its minor arc?`, `${rad - d} cm`, [`${d} cm`, `${rad + d} cm`, `${rad} cm`]);
  },
  circ_inscribed(r) {
    const x = ri(r, 2, 17) * 10;
    return pick(r, [0, 1]) ? mk(`The central angle ∠AOB is ${x}°. What is the inscribed angle ∠ACB on the same arc?`, `${x / 2}°`, [`${2 * x}°`, `${x}°`, `${180 - x}°`])
      : mk(`The inscribed angle ∠ACB is ${x / 2}°. What is the central angle ∠AOB on the same arc?`, `${x}°`, [`${x / 4}°`, `${x / 2}°`, `${180 - x / 2}°`]);
  },
  circ_cyclic(r) {
    const x = ri(r, 5, 17) * 5;
    return mk(`ABCD is a cyclic quadrilateral and ∠A = ${x}°. What is ∠C?`, `${180 - x}°`, [`${x}°`, `${360 - x}°`, `${90 - x / 2}°`].filter((s) => s !== `${180 - x}°`));
  },
  circ_pyth_radius(r) {
    const [a, b, c] = pick(r, TRIPLES);
    return mk(`A right triangle has legs ${a} cm and ${b} cm. What is the radius of its circumscribed circle?`, f(c / 2), [f(c), f((a + b) / 2), f(c / 2 + 1)]);
  },
  circ_position(r) {
    const rad = ri(r, 3, 9), d = pick(r, [rad - 1, rad, rad + 2]);
    const all = ["separate (no common point)", "tangent (one common point)", "secant (two common points)"];
    const ans = d < rad ? 2 : d === rad ? 1 : 0;
    return mk(`A circle has radius ${rad} cm. A line is ${d} cm from its centre. How is the line related to the circle?`, all[ans], all.filter((_, i) => i !== ans));
  },
  circ_tangent_len(r) {
    const [rad, pa, po] = pick(r, TRIPLES);
    return mk(`PA is tangent to a circle with centre O at A. The radius is ${rad} and PO = ${po}. How long is PA?`, f(pa), [f(po - rad), f(po + rad), f(pa + 1)]);
  },
  circ_incircle(r) {
    const [a, b, c] = pick(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]]);
    return mk(`A right triangle has legs ${a} and ${b} and hypotenuse ${c}. What is the radius of its inscribed circle?`, f((a + b - c) / 2), [f(a + b - c), f((a + b + c) / 2), f(c / 2)]);
  },
  circ_polygon_angle(r) {
    const n = pick(r, [5, 6, 8, 9, 10, 12]);
    const v = ((n - 2) * 180) / n;
    return mk(`What is each interior angle of a regular polygon with ${n} sides?`, `${v}°`, [`${360 / n}°`, `${180 / n}°`, `${(n - 2) * 180}°`]);
  },
  circ_polygon_central(r) {
    const n = pick(r, [3, 4, 5, 6, 8, 9, 10, 12]);
    return mk(`A regular ${n}-gon is inscribed in a circle. What is the central angle subtended by one side?`, `${360 / n}°`, [`${180 / n}°`, `${((n - 2) * 180) / n}°`, `${720 / n}°`]);
  },
  circ_polygon_side(r) {
    const rad = ri(r, 2, 9), v = pick(r, [0, 1, 2]);
    const names = ["regular hexagon", "square", "equilateral triangle"], vals = [`${rad}`, `${rad}√2`, `${rad}√3`];
    return mk(`A ${names[v]} is inscribed in a circle of radius ${rad}. What is its side length?`, vals[v], vals.filter((_, i) => i !== v).concat([`${2 * rad}`]));
  },
};

// Hard multi-step word problems by topic: [story, answer, unit, common-mistake answers] from two whole numbers.
type T = (a: number, b: number) => [string, number, string, number[]?];
const WP: Record<string, T[]> = {
  shape: [
    (a) => [`A rectangle has area ${12 * a * a} cm² and perimeter ${14 * a} cm. How long is its diagonal?`, 5 * a, " cm", [7 * a, 12 * a, 4 * a]],
    (a) => [`A rhombus has perimeter ${20 * a} cm and one diagonal of ${6 * a} cm. What is its area?`, 24 * a * a, " cm²", [48 * a * a, 30 * a * a, 12 * a * a]],
    (a) => [`A square has a diagonal of ${8 * a}√2 cm. A rectangle ${6 * a} cm wide has the same perimeter. How long is it?`, 10 * a, " cm", [8 * a, 16 * a, 14 * a]],
    (a, b) => [`A ${20 * a} m by ${12 * a} m lawn has a path ${b} m wide all the way round its outside. What is the area of the path?`, 64 * a * b + 4 * b * b, " m²", [64 * a * b, 32 * a * b + 4 * b * b, 2 * b * (20 * a + 12 * a) + 2 * b]]],
  quad: [
    (a) => [`The squares of two consecutive positive integers add up to ${2 * a * a + 2 * a + 1}. What is the larger integer?`, a + 1, "", [a, 2 * a + 1, a + 2]],
    (a, b) => [`Two numbers have sum ${2 * a + b} and product ${a * (a + b)}. What is the sum of their squares?`, a * a + (a + b) * (a + b), "", [(2 * a + b) ** 2, 2 * a * (a + b), a * a + b * b]],
    (a) => [`For what value of k does x² ${MINUS} ${2 * a}x + k = 0 have exactly one solution?`, a * a, "", [2 * a, a, 4 * a * a]],
    (a, b) => [`Adding a border ${b} cm wide all round a square increases its area by ${4 * a * b + 4 * b * b} cm². What was the original side?`, a, " cm", [a + b, 2 * a, a + 2 * b]],
    (a) => [`Each of n students sends a card to every other student, ${a * (a - 1)} cards in all. If 3 more students join, how many cards are sent?`, (a + 3) * (a + 2), " cards", [a * (a - 1) + 3, (a + 3) * (a + 3), a * (a - 1) * 2]]],
  prob: [
    (a, b) => [`A bag holds ${a} red and ${b} blue marbles. In how many ordered ways can two marbles of different colours be picked one after the other?`, 2 * a * b, " ways", [a * b, a * b * 3, (a + b) * (a + b - 1)]],
    (a, b) => [`In how many ways can a committee of 3 be chosen from ${a + b + 2} students?`, ((a + b + 2) * (a + b + 1) * (a + b)) / 6, " ways", [(a + b + 2) * (a + b + 1) * (a + b), ((a + b + 2) * (a + b + 1)) / 2, (a + b + 2) ** 3]],
    (a) => [`How many of the numbers 1 to ${10 * a} are multiples of neither 2 nor 5?`, 4 * a, "", [5 * a, 8 * a, 6 * a]],
    (a, b) => [`A code has 3 characters chosen from ${a + b} symbols and no symbol may repeat. How many codes are there?`, (a + b) * (a + b - 1) * (a + b - 2), " codes", [(a + b) ** 3, ((a + b) * (a + b - 1) * (a + b - 2)) / 6, (a + b) * (a + b - 1)]],
    (a, b) => [`A game costs $${a} to play. A fair die is rolled and you win $${6 * (a + b)} if it shows 6, otherwise nothing. What is your average profit per play?`, b, " dollars", [a + b, 6 * (a + b) - a, a]]],
  sim: [
    (a, b) => [`A model ship is built at scale 1 : ${b}. The model holds ${a} cm³ of water. What is the real ship's volume?`, a * b ** 3, " cm³", [a * b * b, a * b, a * 3 * b]],
    (a) => [`Two similar cones have heights in ratio 2 : 3. The smaller has surface area ${4 * a} cm². What is the larger one's surface area?`, 9 * a, " cm²", [6 * a, 12 * a, 8 * a]],
    (a) => [`Joining the midpoints of the sides of a triangle of area ${8 * a} cm² makes a smaller triangle. What is its area?`, 2 * a, " cm²", [4 * a, a, 3 * a]],
    (a) => [`A 2 m post casts a 1.5 m shadow. At that moment a tower's shadow is ${6 * a} m long. How tall is the tower?`, 8 * a, " m", [9 * a, 4.5 * a, 6 * a]],
    (a, b) => [`In triangle ABC, DE ∥ BC with D on AB. AD = ${a} cm, DB = ${b} cm and BC = ${3 * (a + b)} cm. How long is DE?`, 3 * a, " cm", [3 * b, a + b, 3 * (a + b) - b]]],
  proj: [
    (a, b) => [`A ${b + 2} cm cube is painted outside, then cut into 1 cm cubes. How many have exactly one painted face?`, 6 * b * b, " cubes", [12 * b, 6 * (b + 2) ** 2, (b - 1) ** 3]],
    (a, b) => [`How many cm³ more volume does a cube of side ${2 * b} cm have than a cube of side ${b} cm?`, 7 * b ** 3, " cm³", [8 * b ** 3, 6 * b ** 3, 4 * b * b]],
    (a) => [`A 3 m pole casts a 2 m shadow. A building's shadow is ${2 * a} m longer than the pole's. How tall is the building?`, 3 * a + 3, " m", [3 * a, 2 * a + 2, 3 * a + 2]],
    (a, b) => [`A solid block is ${a} cm by ${b} cm by 4 cm. A 1 cm by 1 cm square hole is drilled through the 4 cm length. What volume remains?`, 4 * (a * b - 1), " cm³", [4 * a * b - 1, 4 * a * b, 4 * (a * b - 4)]],
    (a, b) => [`A rectangle ${2 * b}π cm by ${a} cm is rolled into a tube along its ${2 * b}π cm side. What is the tube's volume?`, a * b * b, "π cm³", [2 * a * b, a * b * b * 2, a * b]]],
  inv: [
    (a, b) => [`${4 * a} workers can finish a job in ${3 * b} days. After ${b} days, ${2 * a} workers leave. How many more days are needed?`, 4 * b, " days", [2 * b, 3 * b, 6 * b]],
    (a) => [`A pump fills a tank in ${2 * a} hours, but a leak empties a full tank in ${6 * a} hours. How long does it take to fill the tank with both?`, 3 * a, " hours", [4 * a, 2 * a, 8 * a]],
    (a) => [`A cyclist rides to town at ${3 * a} km/h and back at ${6 * a} km/h. What is her average speed for the round trip?`, 4 * a, " km/h", [4.5 * a, 9 * a, 3 * a]],
    (a, b) => [`A hostel has food for ${6 * a} students for ${4 * b} days. Then ${2 * a} more students arrive at once. How many days will the food last?`, 3 * b, " days", [2 * b, 4 * b - 2, 8 * b]]],
  trig: [
    (a) => [`A right triangle with angles 30°, 60°, 90° has hypotenuse ${4 * a} cm. What is its area?`, 2 * a * a, "√3 cm²", [4 * a * a, a * a, 8 * a * a]],
    (a) => [`A right triangle has legs ${3 * a} cm and ${4 * a} cm. How long is the altitude to its hypotenuse?`, 2.4 * a, " cm", [2 * a, 3.5 * a, 5 * a]],
    (a) => [`A tower is ${5 * a} m tall. You stand ${12 * a} m from its base, then walk ${7 * a} m towards it. How far are you now from the top of the tower?`, 5 * a, "√2 m", [13 * a, 5 * a, 12 * a]],
    (a) => [`In a right triangle sin θ = 5/13 and the side opposite θ is ${5 * a} cm. What is the triangle's perimeter?`, 30 * a, " cm", [17 * a, 18 * a, 25 * a]],
    (a) => [`A ship sails ${12 * a} km north, then ${16 * a} km east, then straight back to the start. How far does it sail in total?`, 48 * a, " km", [40 * a, 28 * a, 56 * a]]],
  qf: [
    (a, b) => [`The parabola y = x² + px + q has its vertex at (${a}, ${MINUS}${b}). What is q?`, a * a - b, "", [a * a + b, a * a, b]],
    (a) => [`A shop sells (${12 * a} ${MINUS} x) items a day at x dollars each. What is its greatest possible daily revenue?`, 36 * a * a, " dollars", [6 * a, 12 * a * a, 72 * a * a]],
    (a, b) => [`The parabola y = x² meets the line y = ${2 * a + b}x ${MINUS} ${a * (a + b)} at two points. How far apart are their x-coordinates?`, b, "", [2 * a + b, a, a + b]],
    (a, b) => [`A ball is thrown from a cliff: h = ${MINUS}t² + ${2 * a}t + ${b} metres. What is its greatest height?`, a * a + b, " m", [a * a, 2 * a + b, a + b]],
    (a) => [`${8 * a} m of fence encloses a rectangular pen against a straight wall, with no fence on the wall side. What is the greatest possible area?`, 8 * a * a, " m²", [16 * a * a, 4 * a * a, 12 * a * a]]],
  circ: [
    (a) => [`A circle has radius ${10 * a} cm. An inscribed angle of 36° stands on an arc. How long is that arc?`, 4 * a, "π cm", [2 * a, 8 * a, 20 * a]],
    (a) => [`A tangent from P to a circle is ${12 * a} cm long and P is ${13 * a} cm from the centre. What is the radius?`, 5 * a, " cm", [a, 25 * a, 12 * a]],
    (a) => [`Two circles share a centre, with radii ${5 * a} cm and ${13 * a} cm. A chord of the larger circle touches the smaller one. How long is the chord?`, 24 * a, " cm", [12 * a, 36 * a, 18 * a]],
    (a) => [`A right triangle is inscribed in a circle of diameter ${26 * a} cm, and one leg is ${10 * a} cm. How long is the other leg?`, 24 * a, " cm", [16 * a, 26 * a, 12 * a]],
    (a, b) => [`A circular pond of radius ${a} m has a path ${b} m wide around it. What is the area of the path?`, 2 * a * b + b * b, "π m²", [2 * a * b, (a + b) * (a + b), 2 * (a + b) * b]]],
};

export function wordProblems(gen: string | undefined, r: RNG): Gen[] {
  const p = (gen ?? "proj").split("_")[0];
  const fam = /^(rhombus|rect|square)$/.test(p) ? "shape" : /^(prop|parallel|midline|angle|homothety)$/.test(p) ? "sim" : p;
  return (WP[fam] ?? WP.proj).flatMap((t) =>
    [0, 1].map(() => {
      const [q, n, u, traps = []] = t(ri(r, 5, 14), ri(r, 3, 9));
      const near = [n + 1, n - 1, n * 2, n + ri(r, 2, 5)];
      return mk(q, f(n) + u, [...traps, ...near].filter((x) => x > 0 && x !== n).map((x) => f(x) + u));
    }));
}
