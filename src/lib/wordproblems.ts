// Real-life word problems for Maths. Every family has three difficulty levels:
//   1 = easy (one step), 2 = medium (a formula or two steps), 3 = hard (several steps or an equation).
// Numbers are chosen so that answers come out clean. Wrong answers are typical mistakes.
import { RNG, Gen, ri, pick, f, frac, piFrac, mk, MINUS } from "./generators";

export type Level = 1 | 2 | 3;
type WP = (r: RNG, lv: Level) => Gen;

const T3: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]];
const m2 = (n: number) => `${n} m²`;

export const WORD_PROBLEMS: Record<string, WP> = {
  // =============== special parallelograms ===============
  wp_rhombus(r, lv) {
    if (lv === 1) {
      const s = ri(r, 3, 15), item = pick(r, ["rhombus-shaped tile", "diamond-shaped kite", "rhombus-shaped flower bed"]);
      return mk(`A ${item} has sides of ${s} m. How much ribbon is needed to go once around its edge?`, `${4 * s} m`, [`${2 * s} m`, `${s * s} m`, `${s + 4} m`]);
    }
    if (lv === 2) {
      const d1 = 2 * ri(r, 2, 8), d2 = 2 * ri(r, 3, 10);
      return mk(`A window is a rhombus with diagonals of ${d1} dm and ${d2} dm. How much glass (in dm²) is needed to fill it?`, `${(d1 * d2) / 2} dm²`, [`${d1 * d2} dm²`, `${d1 + d2} dm²`, `${(d1 * d2) / 4} dm²`]);
    }
    const [a, b, c] = pick(r, T3), k = ri(r, 1, 3), price = pick(r, [3, 5, 8, 10]);
    return mk(`A rhombus-shaped garden has diagonals of ${2 * a * k} m and ${2 * b * k} m. Fencing costs $${price} per metre. What is the total cost of fencing all four sides?`, `$${4 * c * k * price}`, [`$${(2 * a * k + 2 * b * k) * price}`, `$${2 * a * b * k * k * price}`, `$${2 * c * k * price}`]);
  },
  wp_rect(r, lv) {
    if (lv === 1) {
      const l = ri(r, 4, 9), w = ri(r, 3, 7), p = pick(r, [5, 8, 12]);
      return mk(`A room is ${l} m long and ${w} m wide. Carpet costs $${p} per m². How much does it cost to carpet the whole room?`, `$${l * w * p}`, [`$${2 * (l + w) * p}`, `$${(l + w) * p}`, `$${l * w}`]);
    }
    const [a, b, c] = pick(r, T3), k = ri(r, 1, 4);
    if (lv === 2) return mk(`A TV screen is ${a * k} cm wide and ${b * k} cm tall. What is the length of its diagonal?`, `${c * k} cm`, [`${(a + b) * k} cm`, `${c * k + k} cm`, `${a * b * k * k} cm`]);
    return mk(`A rectangular park is ${a * k * 10} m by ${b * k * 10} m. Sam walks along two sides from one corner to the opposite corner, but Mia takes the diagonal path. How many metres shorter is Mia's route?`, `${(a + b - c) * k * 10} m`, [`${c * k * 10} m`, `${(a + b) * k * 10} m`, `${(a + b + c) * k * 10} m`]);
  },
  wp_square(r, lv) {
    if (lv === 1) {
      const s = ri(r, 3, 12);
      return mk(`A square garden has an area of ${s * s} m². How many metres of fencing go around it?`, `${4 * s} m`, [`${2 * s} m`, `${s * s} m`, `${8 * s} m`]);
    }
    if (lv === 2) {
      const s = ri(r, 3, 12);
      return mk(`A square tablecloth has sides of ${s} dm. A ribbon is sewn from one corner to the opposite corner. How long is the ribbon?`, `${s}√2 dm`, [`${2 * s} dm`, `${s} dm`, `${s}√3 dm`]);
    }
    const d = ri(r, 3, 12);
    return mk(`The diagonal of a square mirror is ${d}√2 cm. What is the area of the mirror?`, `${d * d} cm²`, [`${2 * d * d} cm²`, `${4 * d} cm²`, `${d * d * d} cm²`]);
  },

  // =============== quadratic equations ===============
  wp_quad_area(r, lv) {
    if (lv === 1) {
      const s = ri(r, 3, 15);
      return mk(`A square playground has an area of ${s * s} m². How long is each side?`, `${s} m`, [`${s * 2} m`, `${s * s} m`, `${(s * s) / 4} m`]);
    }
    if (lv === 2) {
      const w = ri(r, 3, 9), k = ri(r, 2, 6);
      return mk(`A rectangular garden is ${k} m longer than it is wide. Its area is ${w * (w + k)} m². How wide is it?`, `${w} m`, [`${w + k} m`, `${k} m`, `${w + 1} m`]);
    }
    const l = ri(r, 8, 16), w = ri(r, 5, 10), x = ri(r, 1, 3);
    return mk(`A ${l} m by ${w} m lawn is surrounded by a path of equal width. The lawn and path together cover ${(l + 2 * x) * (w + 2 * x)} m². How wide is the path?`, `${x} m`, [`${x + 1} m`, `${2 * x} m`, `${x * x + 1} m`]);
  },
  wp_quad_consec(r, lv) {
    if (lv === 1) {
      const n = ri(r, 5, 14);
      return mk(`The product of two consecutive page numbers is ${n * (n + 1)}. What is the smaller page number?`, `${n}`, [`${n + 1}`, `${n - 1}`, `${2 * n + 1}`]);
    }
    if (lv === 2) {
      const n = pick(r, [3, 5, 7, 9, 11, 13]);
      return mk(`Two neighbouring houses have odd door numbers whose product is ${n * (n + 2)}. What is the smaller door number?`, `${n}`, [`${n + 2}`, `${n + 1}`, `${n - 2}`]);
    }
    const n = ri(r, 3, 12);
    return mk(`Two consecutive whole numbers have squares that add up to ${n * n + (n + 1) * (n + 1)}. What is the smaller number?`, `${n}`, [`${n + 1}`, `${n - 1}`, `${2 * n + 1}`]);
  },
  wp_quad_growth(r, lv) {
    if (lv === 1) {
      const a = pick(r, [40, 60, 80, 120, 200]), p = pick(r, [10, 25, 50]);
      return mk(`A game console costs $${a}. Its price goes up by ${p}%. What is the new price?`, `$${(a * (100 + p)) / 100}`, [`$${a + p}`, `$${(a * p) / 100}`, `$${(a * (100 - p)) / 100}`]);
    }
    if (lv === 2) {
      const rate = pick(r, [10, 20, 50]), a = ri(r, 1, 5) * 100, b = a * (1 + rate / 100) ** 2;
      return mk(`An online shop's sales grow by the same percentage each month. They were $${a} in month 1 and $${f(b)} in month 3. What is the monthly growth rate?`, `${rate}%`, [`${f((b / a - 1) * 50)}%`, `${f((b / a - 1) * 100)}%`, `${rate + 10}%`]);
    }
    const [p0, x] = pick(r, [[10000, 10], [5000, 20], [20000, 10], [2500, 20]] as [number, number][]);
    const p2 = (p0 * (100 + x) * (100 + x)) / 10000, p3 = (p2 * (100 + x)) / 100;
    return mk(`A town grew from ${p0} people to ${p2} people in two years at the same yearly rate. If the trend continues, how many people will live there one year later?`, `${f(p3)}`, [`${f(p2 + (p2 - p0))}`, `${f((p2 * (100 + 2 * x)) / 100)}`, `${f(p2 + p0 / 10)}`]);
  },
  wp_quad_handshake(r, lv) {
    if (lv === 1) {
      const n = ri(r, 4, 10);
      return mk(`At a party, ${n} friends each shake hands once with every other friend. How many handshakes are there?`, `${(n * (n - 1)) / 2}`, [`${n * (n - 1)}`, `${n * n}`, `${n}`]);
    }
    if (lv === 2) {
      const n = ri(r, 5, 12);
      return mk(`At a meeting everyone shakes hands once with everyone else, making ${(n * (n - 1)) / 2} handshakes. How many people are there?`, `${n}`, [`${n + 1}`, `${(n * (n - 1)) / 2}`, `${n - 1}`]);
    }
    const n = ri(r, 4, 12);
    return mk(`In a football league every team plays every other team twice (home and away), giving ${n * (n - 1)} matches in total. How many teams are in the league?`, `${n}`, [`${n + 1}`, `${n - 1}`, `${(n * (n - 1)) / 2}`]);
  },
  wp_quad_ball(r, lv) {
    const thing = pick(r, ["A ball is thrown straight up", "A water fountain shoots a jet upward", "An arrow is fired straight up"]);
    if (lv === 1) {
      const v = pick(r, [20, 30, 40]), t = pick(r, [1, 2]);
      return mk(`${thing}. Its height after t seconds is h = ${v}t ${MINUS} 5t² metres. What is its height after ${t} s?`, `${v * t - 5 * t * t} m`, [`${v * t} m`, `${v * t + 5 * t * t} m`, `${v - 5 * t} m`]);
    }
    if (lv === 2) {
      const k = ri(r, 2, 6);
      return mk(`A coin is dropped from a bridge ${5 * k * k} m above the water. Its height is h = ${5 * k * k} ${MINUS} 5t² metres after t seconds. How many seconds until it hits the water?`, `${k} s`, [`${k * k} s`, `${5 * k} s`, `${k + 1} s`]);
    }
    const t1 = ri(r, 1, 3), t2 = ri(r, t1 + 1, 6), v = 5 * (t1 + t2), h = 5 * t1 * t2;
    return mk(`${thing}, with height h = ${v}t ${MINUS} 5t² metres after t seconds. It is at a height of ${h} m twice. After how many seconds is it first at that height?`, `${t1} s`, [`${t2} s`, `${v / 5} s`, `${v / 10} s`]);
  },
  wp_vieta(r, lv) {
    let a = ri(r, 2, 11), b = ri(r, a + 1, 13);
    if (lv === 1) return mk(`Two sisters' ages add up to ${a + b} and multiply to ${a * b}. How old is the older sister?`, `${b}`, [`${a}`, `${a + b}`, `${b + 1}`]);
    if (lv === 2) return mk(`A rectangular notice board has a perimeter of ${2 * (a + b)} dm and an area of ${a * b} dm². How long is its longer side?`, `${b} dm`, [`${a} dm`, `${a + b} dm`, `${a * b} dm`]);
    return mk(`Two cables have lengths x and y metres with x + y = ${a + b} and xy = ${a * b}. What is x² + y²?`, `${a * a + b * b}`, [`${(a + b) * (a + b)}`, `${(a + b) * (a + b) + 2 * a * b}`, `${a * b}`]);
  },

  // =============== probability ===============
  wp_prob_bag(r, lv) {
    const thing = pick(r, ["marbles", "sweets", "socks in a drawer"]);
    if (lv === 1) {
      const a = ri(r, 2, 8), b = ri(r, 2, 8);
      return mk(`A bag holds ${a} red and ${b} blue ${thing}. One is taken at random. What is the probability that it is red?`, frac(a, a + b), [frac(b, a + b), frac(a, b), frac(1, a + b)]);
    }
    if (lv === 2) {
      const a = ri(r, 2, 6), b = ri(r, 2, 6), c = ri(r, 2, 6), n = a + b + c;
      return mk(`A bag holds ${a} red, ${b} blue and ${c} green ${thing}. One is taken at random. What is the probability that it is NOT red?`, frac(b + c, n), [frac(a, n), frac(b, n), frac(c, n)]);
    }
    const a = ri(r, 3, 6), b = ri(r, 2, 5), n = a + b;
    return mk(`A bag holds ${a} red and ${b} blue ${thing}. Two are taken one after the other without putting the first back. What is the probability that both are red?`, frac(a * (a - 1), n * (n - 1)), [frac(a * a, n * n), frac(2 * a, n), frac(a * b, n * (n - 1))]);
  },
  wp_prob_dice(r, lv) {
    if (lv === 1) {
      const k = ri(r, 1, 4);
      return mk(`In a board game you need to roll more than ${k} on a fair die to move ahead. What is the probability?`, frac(6 - k, 6), [frac(k, 6), frac(1, 6), frac(7 - k, 6)]);
    }
    if (lv === 2) {
      const s = pick(r, [4, 5, 6, 8, 9, 10]), ways = 6 - Math.abs(s - 7);
      return mk(`Two fair dice are rolled for a board game. What is the probability that the total is ${s}?`, frac(ways, 36), [frac(1, 36), frac(ways, 12), frac(ways + 1, 36)]);
    }
    const v = pick(r, [0, 1, 2]);
    if (v === 0) return mk(`Two fair dice are rolled. What is the probability that at least one of them shows a 6?`, frac(11, 36), [frac(1, 3), frac(1, 6), frac(25, 36)]);
    if (v === 1) return mk(`Two fair dice are rolled. What is the probability that the total is at least 9?`, frac(10, 36), [frac(1, 4), frac(9, 36), frac(4, 36)]);
    return mk(`Two fair dice are rolled. What is the probability that neither die shows a 6?`, frac(25, 36), [frac(11, 36), frac(5, 6), frac(1, 36)]);
  },
  wp_prob_freq(r, lv) {
    if (lv === 1) {
      const n = pick(r, [20, 40, 50, 100]), s = Math.round(n * pick(r, [0.4, 0.5, 0.6, 0.7, 0.8]));
      return mk(`In practice a basketball player scored ${s} of ${n} shots. Based on this, what is the estimated probability that the next shot scores?`, frac(s, n), [frac(n - s, n), frac(s, n - s), frac(1, n)]);
    }
    if (lv === 2) {
      const n = 100, x = ri(r, 2, 6), N = pick(r, [2000, 5000, 8000]);
      return mk(`A factory checks ${n} bulbs and finds ${x} faulty. About how many faulty bulbs should it expect in a day's output of ${N} bulbs?`, `${(N * x) / n}`, [`${x * n}`, `${f(N / x)}`, `${N - (N * x) / n}`]);
    }
    const T = pick(r, [20, 25, 40, 50]), k = ri(r, 2, 6), D = 200, drawn = (D * k) / T;
    return mk(`A bag has ${T} balls, some red. A ball is drawn and replaced ${D} times, and red appears ${drawn} times. Estimate how many red balls are in the bag.`, `${k}`, [`${drawn}`, `${T - k}`, `${k + 2}`]);
  },

  // =============== similar figures ===============
  wp_shadow(r, lv) {
    if (lv === 1) {
      const h0 = ri(r, 1, 3), q = pick(r, [2, 3]), m = ri(r, 4, 9);
      return mk(`At noon a ${h0} m stick casts a ${h0 * q} m shadow. At the same time a tree casts a ${h0 * q * m} m shadow. How tall is the tree?`, `${h0 * m} m`, [`${h0 * q * m} m`, `${h0 * q * q * m} m`, `${h0 * m + h0} m`]);
    }
    if (lv === 2) {
      const s0 = pick(r, [2, 3]), m = ri(r, 3, 8), h = 1.5;
      return mk(`Mia is 1.5 m tall and her shadow is ${s0} m long. At the same moment the flagpole's shadow is ${s0 * m} m long. How tall is the flagpole?`, `${f(h * m)} m`, [`${s0 * m} m`, `${f(h * m + h)} m`, `${f((h * m) / 2)} m`]);
    }
    const h0 = 2, s0 = 3, g = s0 * ri(r, 3, 8), w = ri(r, 2, 6);
    return mk(`A ${h0} m pole casts a ${s0} m shadow. At that time a building's shadow is ${g} m long on level ground and then climbs ${w} m up a wall. How tall is the building?`, `${f((h0 * g) / s0 + w)} m`, [`${f((h0 * g) / s0)} m`, `${f(g + w)} m`, `${f((h0 * (g + w)) / s0)} m`]);
  },
  wp_map_scale(r, lv) {
    if (lv === 1) {
      const k = pick(r, [2, 5, 10]), d = ri(r, 3, 12);
      return mk(`On a map, 1 cm stands for ${k} km. Two towns are ${d} cm apart on the map. How far apart are they in real life?`, `${k * d} km`, [`${d} km`, `${k + d} km`, `${(k * d) / 10} km`]);
    }
    if (lv === 2) {
      const n = pick(r, [20, 25, 50]), L = pick(r, [8, 12, 16, 20, 24]);
      return mk(`A model car is built at a scale of 1 : ${n}. The model is ${L} cm long. How long is the real car in metres?`, `${f((L * n) / 100)} m`, [`${f(L * n)} m`, `${f((L * n) / 10)} m`, `${f(L / n)} m`]);
    }
    const n = pick(r, [25, 50]), w = pick(r, [4, 8, 12]), h = pick(r, [4, 6, 8]);
    return mk(`An architect's model uses a scale of 1 : ${n}. A window on the model measures ${w} cm by ${h} cm. What is the area of the real window in m²?`, `${f((w * n * h * n) / 10000)} m²`, [`${f((w * h * n) / 100)} m²`, `${f((w * n + h * n) / 100)} m²`, `${f(w * h)} m²`]);
  },
  wp_photo(r, lv) {
    const w = pick(r, [4, 5, 6]), h = pick(r, [6, 8, 9]);
    if (lv === 1) {
      const k = ri(r, 2, 5);
      return mk(`A ${w} cm by ${h} cm photo is enlarged to be ${w * k} cm wide, keeping its shape. How tall is the enlargement?`, `${h * k} cm`, [`${h + w * k - w} cm`, `${h * k + k} cm`, `${h} cm`]);
    }
    if (lv === 2) {
      const k = ri(r, 2, 5);
      return mk(`A poster is an exact enlargement of a ${w} cm by ${h} cm print, with every length ${k} times as long. How many times as large is the poster's area?`, `${k * k}`, [`${k}`, `${2 * k}`, `${k * k * k}`]);
    }
    const q = ri(r, 2, 4), W = pick(r, [10, 12, 15]);
    return mk(`A photo that is ${W} cm wide is enlarged, keeping its shape, so that its area becomes ${q * q} times as big. How wide is the enlargement?`, `${W * q} cm`, [`${W * q * q} cm`, `${W + q} cm`, `${W * 2 * q} cm`]);
  },
  wp_mirror(r, lv) {
    const [h, a, b] = pick(r, [[1.5, 2, 8], [1.6, 2, 10], [1.8, 3, 12], [1.5, 3, 12], [1.6, 4, 16]] as [number, number, number][]);
    const T = (h * b) / a;
    if (lv === 1) return mk(`To measure a tree, Tom places a mirror on the ground. His eyes are ${h} m above the ground and ${a} m from the mirror. He sees the top of the tree when the mirror is ${b} m from the tree. How tall is the tree?`, `${f(T)} m`, [`${f(h * a)} m`, `${f(T + h)} m`, `${f(b)} m`]);
    if (lv === 2) return mk(`A tree is ${f(T)} m tall. Tom (eye height ${h} m) stands ${a} m from a mirror on the ground and just sees the treetop. How far is the mirror from the tree?`, `${b} m`, [`${f(T)} m`, `${b + a} m`, `${f(b / 2)} m`]);
    return mk(`A ${f(T)} m tall tree, a mirror on the ground and an observer are in a straight line. The mirror is ${b} m from the tree and ${a} m from the observer, who just sees the treetop. How high are the observer's eyes above the ground?`, `${h} m`, [`${f(T)} m`, `${f((T * b) / a)} m`, `${f(h + 0.5)} m`]);
  },
  wp_prop_split(r, lv) {
    if (lv === 1) {
      const a = pick(r, [2, 3, 4]), m = ri(r, 2, 4), b = a * m, c = ri(r, 2, 6) * a;
      return mk(`Three parallel streets cross two straight roads. On road A the blocks are ${a} and ${b} blocks long. On road B the first block is ${c} units long. How long is the second block on road B?`, `${c * m}`, [`${c + b - a}`, `${f((c * a) / b)}`, `${c * a}`]);
    }
    if (lv === 2) {
      const b = 2 * ri(r, 3, 12), thing = pick(r, ["triangular sail", "triangular roof frame", "triangular banner"]);
      return mk(`A ${thing} has a base of ${b} m. A rope joins the midpoints of the two slanted sides. How long is the rope?`, `${b / 2} m`, [`${b} m`, `${b / 4} m`, `${2 * b} m`]);
    }
    const [a, b, c] = pick(r, [[4, 6, 10], [3, 6, 12], [6, 9, 15], [8, 12, 20], [10, 15, 10], [4, 8, 9]] as [number, number, number][]);
    return mk(`In a triangular plot ABC, AB = ${a} m, AC = ${b} m and BC = ${c} m. A path from A bisects angle A and meets BC at D. How long is BD?`, `${f((c * a) / (a + b))} m`, [`${f((c * b) / (a + b))} m`, `${f(c / 2)} m`, `${f((a * b) / c)} m`]);
  },
  wp_area_ratio(r, lv) {
    if (lv === 1) {
      const p = ri(r, 3, 8) * 2, k = ri(r, 2, 4);
      return mk(`Two triangular flags are similar. The small one has a perimeter of ${p} dm, and every side of the big one is ${k} times as long. What is the big flag's perimeter?`, `${p * k} dm`, [`${p * k * k} dm`, `${p + k} dm`, `${p * (k - 1)} dm`]);
    }
    if (lv === 2) {
      const w = ri(r, 2, 5), k = ri(r, 2, 4), A = ri(r, 3, 9) * 2;
      return mk(`A logo is ${w} cm wide and has an area of ${A} cm². It is enlarged to ${w * k} cm wide with the same shape. What is the new area?`, `${A * k * k} cm²`, [`${A * k} cm²`, `${A + k} cm²`, `${A * k * k * k} cm²`]);
    }
    const t = ri(r, 2, 5), k = ri(r, 2, 4);
    return mk(`A mural 2 m wide needs ${t} tins of paint. A similar mural that is ${2 * k} m wide is painted in the same way. How many tins are needed?`, `${t * k * k}`, [`${t * k}`, `${t + k}`, `${t * k * k * k}`]);
  },
  wp_projector(r, lv) {
    if (lv === 1) {
      const w = ri(r, 3, 8), k = ri(r, 3, 6);
      return mk(`A projector enlarges a slide ${k} times. The slide is ${w} cm wide. How wide is the picture on the screen?`, `${w * k} cm`, [`${w + k} cm`, `${w * k * k} cm`, `${w * (k - 1)} cm`]);
    }
    if (lv === 2) {
      const k = ri(r, 3, 6), o = pick(r, [20, 30, 40]), h = ri(r, 2, 6);
      return mk(`A lamp is ${o} cm from a slide that is ${h} cm tall, and the screen is ${o * k} cm from the lamp. How tall is the image on the screen?`, `${h * k} cm`, [`${h * (k - 1)} cm`, `${h + o} cm`, `${h * k * k} cm`]);
    }
    const w = ri(r, 2, 4), h = ri(r, 2, 4), k = ri(r, 2, 5);
    return mk(`A slide measures ${w} cm by ${h} cm and the projector enlarges every length ${k} times. What is the area of the image on the screen?`, `${w * h * k * k} cm²`, [`${w * h * k} cm²`, `${(w + h) * k} cm²`, `${w * h * k * k * k} cm²`]);
  },

  // =============== inverse proportion ===============
  wp_inv_work(r, lv) {
    if (lv === 1) {
      const w = pick(r, [3, 4, 5, 6]), d = ri(r, 4, 9);
      return mk(`${w} painters take ${d} days to paint a school. How many days would ${2 * w} painters take at the same speed?`, f(d / 2), [`${d * 2}`, `${d - 2}`, `${d + w}`]);
    }
    if (lv === 2) {
      const w = pick(r, [6, 8, 10, 12]), d = pick(r, [10, 12, 15]), t = w * d;
      const w2 = pick(r, [2, 3, 4, 5, 6].filter((x) => t % x === 0 && x < w));
      return mk(`${w} workers can finish a job in ${d} days. Only ${w2} workers are available. How many days will they need at the same pace?`, f(t / w2), [f((d * w2) / w), f(d + (w - w2)), f(t)]);
    }
    const W = pick(r, [6, 8, 10, 12]), D = pick(r, [10, 12, 15]), d1 = pick(r, [2, 3, 4, 5]), rem = W * (D - d1);
    const W2 = pick(r, [2, 3, 4, 5, 6, 8].filter((x) => rem % x === 0 && x < W));
    return mk(`${W} workers start a job that should take ${D} days. After ${d1} days some workers leave and only ${W2} remain, working at the same pace. How many more days are needed to finish?`, f(rem / W2), [f((W * D) / W2), f(D - d1), f((W * (D - d1)) / W)]);
  },
  wp_inv_speed(r, lv) {
    const v = pick(r, [40, 60, 80, 90]), t = pick(r, [2, 3, 4, 6]), d = v * t;
    if (lv === 1) {
      const v2 = pick(r, [20, 30, 40, 45, 48, 50, 60, 72, 80, 90, 100, 120].filter((x) => d % x === 0 && x !== v));
      return mk(`A bus travelling at ${v} km/h takes ${t} hours for a trip. How long would the same trip take at ${v2} km/h?`, `${f(d / v2)} h`, [`${f((t * v2) / v)} h`, `${f(t + Math.abs(v2 - v) / 10)} h`, `${f(d)} h`]);
    }
    if (lv === 2) {
      const t2 = pick(r, [1, 2, 3, 4, 5, 6, 8, 12].filter((x) => d % x === 0 && x !== t));
      return mk(`A cyclist rides at ${v} km/h and needs ${t} hours. To arrive in ${t2} hours instead, what speed is needed?`, `${f(d / t2)} km/h`, [`${f(v * t2)} km/h`, `${f((v * t2) / t)} km/h`, `${f(d)} km/h`]);
    }
    const [v0, dv] = pick(r, [[40, 20], [30, 15], [60, 20], [20, 10], [45, 15], [40, 10]] as [number, number][]);
    const D = (v0 * (v0 + dv)) / dv;
    return mk(`A ${D} km journey takes exactly 1 hour less if the speed is increased by ${dv} km/h. What was the original speed?`, `${v0} km/h`, [`${v0 + dv} km/h`, `${dv} km/h`, `${D / 3} km/h`]);
  },
  wp_inv_cost(r, lv) {
    if (lv === 1) {
      const n = pick(r, [4, 5, 6]), m = pick(r, [2, 3, 8, 10, 12].filter((x) => x !== n)), per = ri(r, 2, 6) * 5, T = per * n * m;
      return mk(`A $${T} bill is shared equally by ${n} friends. How much would each person pay if ${m} friends shared it?`, `$${T / m}`, [`$${T / n}`, `$${T / m + n}`, `$${(T / n) * m}`]);
    }
    if (lv === 2) {
      const [n, d] = pick(r, [[4, 5], [4, 10], [6, 3], [6, 6], [8, 2], [8, 4]] as [number, number][]);
      const T = (d * n * (n + 2)) / 2;
      return mk(`A taxi fare of $${T} is shared equally. If 2 more people joined, each person would pay $${d} less. How many people are sharing the fare now?`, `${n}`, [`${n + 2}`, `${n - 2}`, `${d}`]);
    }
    const A = pick(r, [24, 36, 48, 60]), maxL = pick(r, [8, 9, 12, 15].filter((x) => A % x === 0));
    return mk(`A rectangular pen must have an area of ${A} m². If its width is x m and its length is y m, the length cannot be more than ${maxL} m. What is the smallest possible width?`, `${A / maxL} m`, [`${maxL} m`, `${A - maxL} m`, `${A / (2 * maxL)} m`]);
  },
  wp_inv_graph(r, lv) {
    if (lv === 1) {
      const P = pick(r, [100, 120, 200]), V = pick(r, [2, 4, 6]);
      return mk(`A gas at a volume of ${V} L has a pressure of ${P} kPa. At constant temperature, the volume is doubled. What is the new pressure?`, `${P / 2} kPa`, [`${P * 2} kPa`, `${P - V} kPa`, `${P + V} kPa`]);
    }
    if (lv === 2) {
      const [m1, d1, m2] = pick(r, [[30, 2, 20], [40, 3, 30], [50, 2, 20], [24, 5, 40], [36, 2, 24]] as [number, number, number][]);
      return mk(`A ${m1} kg child sits ${d1} m from the middle of a seesaw. Where must a ${m2} kg child sit (on the other side) to balance it?`, `${f((m1 * d1) / m2)} m`, [`${f((m2 * d1) / m1)} m`, `${d1} m`, `${f(m1 * d1)} m`]);
    }
    const U = pick(r, [12, 24, 36]), Imax = pick(r, [2, 3, 4].filter((x) => U % x === 0));
    return mk(`In a circuit the current is I = ${U}/R amps, where R is the resistance in ohms. To keep the current at or below ${Imax} A, what is the smallest resistance allowed?`, `${U / Imax} ohms`, [`${U * Imax} ohms`, `${U - Imax} ohms`, `${U / (2 * Imax)} ohms`]);
  },

  // =============== trigonometry ===============
  wp_trig_ladder(r, lv) {
    if (lv === 1) {
      const [a, b, c] = pick(r, T3), k = ri(r, 1, 3);
      return mk(`A ${c * k} m ladder leans against a wall with its foot ${a * k} m from the wall. How high up the wall does it reach?`, `${b * k} m`, [`${(a + b) * k} m`, `${c * k - a * k} m`, `${c * k + a * k} m`]);
    }
    if (lv === 2) {
      const L = 2 * ri(r, 3, 8);
      return mk(`A ${L} m ladder leans against a wall at 60° to the ground. How high up the wall does it reach?`, `${L / 2}√3 m`, [`${L / 2} m`, `${L}√3 m`, `${L}√2/2 m`]);
    }
    const m = pick(r, [5, 6, 8, 10]);
    return mk(`A ${2 * m} m ladder leans at 60° to the ground. Its foot is then pulled out so that it leans at 30°. How far does the top of the ladder slide down?`, `${m}(√3 ${MINUS} 1) m`, [`${m}(√3 + 1) m`, `${m}√3 m`, `${m} m`]);
  },
  wp_trig_ramp(r, lv) {
    if (lv === 1) {
      const h = pick(r, [1, 2, 3]), d = h * pick(r, [8, 10, 12]);
      return mk(`A wheelchair ramp rises ${h} m over a horizontal distance of ${d} m. What is its gradient (rise : run)?`, `1 : ${d / h}`, [`${d / h} : 1`, `${h + 1} : ${d / h}`, `1 : ${d}`]);
    }
    if (lv === 2) {
      const L = 2 * ri(r, 3, 12);
      return mk(`A ramp is ${L} m long and makes an angle of 30° with the ground. How high does it rise?`, `${L / 2} m`, [`${L}√3/2 m`, `${L} m`, `${L * 2} m`]);
    }
    const L1 = 2 * ri(r, 50, 150), k = ri(r, 20, 80);
    return mk(`A mountain road climbs along a ${L1} m stretch at 30° and then along a ${k}√2 m stretch at 45°. What is the total height gained?`, `${L1 / 2 + k} m`, [`${L1 + k} m`, `${L1 / 2 + k * 2} m`, `${L1 / 2} m`]);
  },
  wp_trig_tower(r, lv) {
    if (lv === 1) {
      const d = ri(r, 10, 40);
      return mk(`From a point ${d} m from the foot of a tower, the angle of elevation of the top is 45°. How tall is the tower?`, `${d} m`, [`${d}√3 m`, `${2 * d} m`, `${d}√2 m`]);
    }
    if (lv === 2) {
      const d = ri(r, 10, 30), e = pick(r, [1.5, 1.6, 1.7]);
      return mk(`A surveyor whose eyes are ${e} m above the ground stands ${d} m from a tower and sees the top at an angle of elevation of 60°. How tall is the tower?`, `${d}√3 + ${e} m`, [`${d}√3 m`, `${d} + ${e} m`, `${d}√3 ${MINUS} ${e} m`]);
    }
    const H = ri(r, 2, 8) * 5;
    return mk(`A ${H} m tower stands on level ground. From point A the angle of elevation of its top is 45°, and from point B, which is further away in the same line, it is 30°. How far apart are A and B?`, `${H}(√3 ${MINUS} 1) m`, [`${H}(√3 + 1) m`, `${H}√3 m`, `${H} m`]);
  },
  wp_trig_sun(r, lv) {
    if (lv === 1) {
      const h = ri(r, 3, 15);
      return mk(`When the Sun is at an elevation of 45°, a ${h} m pole casts a shadow. How long is the shadow?`, `${h} m`, [`${h}√2 m`, `${2 * h} m`, `${h}√3 m`]);
    }
    if (lv === 2) {
      const h = ri(r, 3, 15);
      return mk(`When the Sun is at an elevation of 30°, a ${h} m pole casts a shadow. How long is the shadow?`, `${h}√3 m`, [`${h} m`, `${h}√3/3 m`, `${2 * h} m`]);
    }
    const s = ri(r, 2, 6) * 5;
    return mk(`A building casts a shadow ${s} m long on level ground when the Sun's elevation is 60°. How tall is the building?`, `${s}√3 m`, [`${s}√3/3 m`, `${s} m`, `${2 * s} m`]);
  },
  wp_trig_cable(r, lv) {
    if (lv === 1) {
      const [a, b, c] = pick(r, T3), k = ri(r, 1, 3);
      return mk(`A radio mast is ${b * k} m tall. A cable runs from its top to a point on the ground ${a * k} m from the foot of the mast. How long is the cable?`, `${c * k} m`, [`${(a + b) * k} m`, `${c * k + a * k} m`, `${b * k - a * k} m`]);
    }
    if (lv === 2) {
      const L = 2 * ri(r, 5, 20);
      return mk(`A ${L} m guy-wire runs from the top of a pole to the ground and makes an angle of 30° with the ground. How tall is the pole?`, `${L / 2} m`, [`${L}√3/2 m`, `${L} m`, `${L * 2} m`]);
    }
    const h = ri(r, 4, 12);
    return mk(`A ${h} m flagpole is held by one cable on each side. One cable makes a 30° angle with the ground, the other a 45° angle. What is the total length of cable used?`, `${2 * h} + ${h}√2 m`, [`${3 * h} m`, `${2 * h}√2 m`, `${h}√2 + ${h}√3 m`]);
  },

  // =============== quadratic functions ===============
  wp_qf_profit(r, lv) {
    const biz = pick(r, ["lemonade stall", "bakery", "bike-repair shop"]);
    if (lv === 1) {
      const b = pick(r, [8, 10, 12]), c = ri(r, 2, 8), x = ri(r, 2, 4);
      return mk(`A ${biz}'s daily profit is P = ${MINUS}x² + ${b}x ${MINUS} ${c} dollars when it makes x batches. What is the profit for ${x} batches?`, `$${-x * x + b * x - c}`, [`$${x * x + b * x - c}`, `$${b * x - c}`, `$${-x * x + b * x + c}`]);
    }
    if (lv === 2) {
      const a = pick(r, [1, 2]), h = ri(r, 2, 6), m = ri(r, 5, 30), c0 = -a * h * h + m;
      const expr = `${MINUS}${a === 1 ? "" : a}x² + ${2 * a * h}x${c0 < 0 ? ` ${MINUS} ${-c0}` : ` + ${c0}`}`;
      return mk(`A ${biz}'s daily profit is P = ${expr} dollars, where x is the price in dollars. What is the greatest possible daily profit?`, `$${m}`, [`$${h}`, `$${f(c0)}`, `$${m + a * h}`]);
    }
    const p0 = pick(r, [8, 10, 12]), d = pick(r, [4, 5, 10]), xs = ri(r, 2, 5), q0 = 2 * d * xs + d * p0;
    return mk(`A ${biz} sells ${q0} items a day at $${p0} each. For every $1 rise in price it sells ${d} fewer items. What price gives the greatest daily income?`, `$${p0 + xs}`, [`$${xs}`, `$${p0 + 2 * xs}`, `$${p0}`]);
  },
  wp_qf_ball(r, lv) {
    const thing = pick(r, ["A football is kicked upward", "A water rocket is launched", "A tennis ball is hit upward"]);
    const v = pick(r, [10, 20, 30, 40]);
    if (lv === 1) {
      const t = pick(r, [1, 2]);
      return mk(`${thing}. Its height after t seconds is h = ${v}t ${MINUS} 5t² metres. What is the height after ${t} s?`, `${v * t - 5 * t * t} m`, [`${v * t} m`, `${v * t + 5 * t * t} m`, `${v - 5 * t} m`]);
    }
    if (lv === 2) return mk(`${thing}, with height h = ${v}t ${MINUS} 5t² metres after t seconds. After how many seconds does it reach its highest point?`, `${v / 10} s`, [`${v / 5} s`, `${v} s`, `${v / 20} s`]);
    return mk(`${thing}, with height h = ${v}t ${MINUS} 5t² metres after t seconds. What is its greatest height?`, `${(v * v) / 20} m`, [`${(v * v) / 10} m`, `${v} m`, `${v / 10} m`]);
  },
  wp_qf_fence(r, lv) {
    const F = pick(r, [32, 40, 48, 60]);
    if (lv === 1) {
      const w = ri(r, 4, 9);
      return mk(`A farmer has ${F} m of fencing for a rectangular pen. If the pen is ${w} m wide, how long is it?`, `${F / 2 - w} m`, [`${F - w} m`, `${F / 2 + w} m`, `${F - 2 * w} m`]);
    }
    if (lv === 2) {
      const w = ri(r, 4, 9);
      return mk(`A farmer uses ${F} m of fencing for a rectangular pen. If it is ${w} m wide, what is its area?`, `${w * (F / 2 - w)} m²`, [`${w * (F - w)} m²`, `${w * (F / 2 + w)} m²`, `${F / 2 - w} m²`]);
    }
    return mk(`A farmer fences three sides of a rectangular field using ${F} m of fencing; the fourth side is a long wall. What is the largest area that can be enclosed?`, m2((F * F) / 8), [m2((F * F) / 16), m2((F * F) / 4), m2(F * 5)]);
  },
  wp_qf_arch(r, lv) {
    const s = ri(r, 4, 7);
    const shape = pick(r, ["bridge arch", "tunnel entrance"]);
    if (lv === 1) return mk(`A ${shape} is modelled by y = ${s * s} ${MINUS} x², where x and y are in metres. How high is it at the centre (x = 0)?`, `${s * s} m`, [`${s} m`, `${2 * s} m`, `${s * s * 2} m`]);
    if (lv === 2) return mk(`A ${shape} is modelled by y = ${s * s} ${MINUS} x² (metres). The ground is y = 0. How wide is the opening at ground level?`, `${2 * s} m`, [`${s} m`, `${s * s} m`, `${2 * s * s} m`]);
    const w = ri(r, 1, 3);
    return mk(`A tunnel entrance is modelled by y = ${s * s} ${MINUS} x² (metres), with the road at y = 0. A truck is ${2 * w} m wide and drives down the middle. What is the greatest height it can have to just fit?`, `${s * s - w * w} m`, [`${s * s} m`, `${s * s - w} m`, `${s * s - 2 * w * w} m`]);
  },

  // =============== circles ===============
  wp_circ_pizza(r, lv) {
    if (lv === 1) {
      const d = 2 * ri(r, 4, 15);
      return mk(`A pizza has a diameter of ${d} cm. What is its area?`, `${(d / 2) * (d / 2)}π cm²`, [`${d * d}π cm²`, `${d}π cm²`, `${(d / 2)}π cm²`]);
    }
    if (lv === 2) {
      const [d1, d2] = pick(r, [[12, 18], [10, 20], [20, 30], [8, 12]] as [number, number][]);
      return mk(`A small pizza has a diameter of ${d1} cm and a large one has a diameter of ${d2} cm. How many times as much pizza is in the large one?`, `${frac(d2 * d2, d1 * d1)} times`, [`${frac(d2, d1)} times`, `${f(d2 - d1)} times`, `${frac(2 * d2, d1)} times`]);
    }
    const [D, d] = pick(r, [[30, 20], [40, 30], [20, 14], [36, 24]] as [number, number][]);
    const big = (D / 2) ** 2, two = 2 * (d / 2) ** 2, bigWins = big > two, diff = Math.abs(big - two);
    const win = bigWins ? "The big pizza" : "The two small pizzas", lose = bigWins ? "The two small pizzas" : "The big pizza";
    return mk(`A ${D} cm pizza costs the same as two ${d} cm pizzas. Which gives more pizza, and by how much?`, `${win}, by ${diff}π cm²`, [`${lose}, by ${diff}π cm²`, `${win}, by ${diff * 2}π cm²`, `They give the same amount`]);
  },
  wp_circ_wheel(r, lv) {
    if (lv === 1) {
      const d = ri(r, 4, 20) * 5;
      return mk(`A bicycle wheel has a diameter of ${d} cm. How far does the bike move in one full turn of the wheel?`, `${d}π cm`, [`${d / 2}π cm`, `${d * d}π cm`, `${2 * d}π cm`]);
    }
    if (lv === 2) {
      const [rad, n] = pick(r, [[50, 3], [25, 4], [35, 10], [50, 5], [25, 6]] as [number, number][]);
      return mk(`A wheel of radius ${rad} cm makes ${n} complete turns. How far does it roll, in metres?`, `${f((2 * rad * n) / 100)}π m`, [`${f((rad * n) / 100)}π m`, `${f((2 * rad * n))}π m`, `${f((rad * rad * n) / 100)}π m`]);
    }
    const [rad, k] = pick(r, [[35, 7], [25, 5], [50, 4]] as [number, number][]);
    const turns = (k * 100) / (2 * rad);
    return mk(`A wheel of radius ${rad} cm rolls a distance of ${k}π metres. How many complete turns does it make?`, `${f(turns)}`, [`${f(k * 100 / rad)}`, `${f(k)}`, `${f(turns * 2)}`]);
  },
  wp_circ_track(r, lv) {
    if (lv === 1) {
      const R = ri(r, 20, 60);
      return mk(`A circular running track has a radius of ${R} m. How long is one lap?`, `${2 * R}π m`, [`${R}π m`, `${R * R}π m`, `${4 * R}π m`]);
    }
    if (lv === 2) {
      const R = ri(r, 15, 40), n = ri(r, 3, 6);
      return mk(`A circular track has a radius of ${R} m. How far does a runner go in ${n} laps?`, `${2 * R * n}π m`, [`${R * n}π m`, `${2 * R + n}π m`, `${2 * R * R * n}π m`]);
    }
    const w = pick(r, [1, 1.2, 1.5, 2]);
    return mk(`Two runners run on circular lanes of the same centre. The outer lane is ${w} m wider in radius than the inner lane. How much further does the outer runner go in one lap?`, `${f(2 * w)}π m`, [`${f(w)}π m`, `${f(w * w)}π m`, `${f(4 * w)}π m`]);
  },
  wp_circ_clock(r, lv) {
    if (lv === 1) {
      const m = pick(r, [15, 30, 45, 10]);
      return mk(`The minute hand of a clock moves for ${m} minutes. Through what angle does it turn?`, `${m * 6}°`, [`${m * 3}°`, `${m}°`, `${m * 12}°`]);
    }
    if (lv === 2) {
      const L = pick(r, [6, 9, 12]), m = pick(r, [10, 20, 30, 40]);
      return mk(`The minute hand of a clock is ${L} cm long. How far does its tip travel in ${m} minutes?`, piFrac(2 * L * m, 60) + " cm", [piFrac(L * m, 60) + " cm", piFrac(2 * L * m, 30) + " cm", piFrac(L * L * m, 60) + " cm"]);
    }
    const L = pick(r, [3, 6, 9]), hrs = pick(r, [2, 3, 4, 6]);
    return mk(`The hour hand of a clock is ${L} cm long. How far does its tip travel in ${hrs} hours?`, piFrac(2 * L * hrs, 12) + " cm", [piFrac(2 * L * hrs, 6) + " cm", piFrac(L * hrs, 12) + " cm", piFrac(2 * L * hrs, 24) + " cm"]);
  },
  wp_circ_sector(r, lv) {
    if (lv === 1) {
      const R = pick(r, [6, 9, 12]), n = pick(r, [4, 6, 8]);
      return mk(`A round pizza of radius ${R} cm is cut into ${n} equal slices. What is the area of one slice?`, piFrac(R * R, n) + " cm²", [piFrac(R * R, 1) + " cm²", piFrac(2 * R, n) + " cm²", piFrac(R * R, 2 * n) + " cm²"]);
    }
    if (lv === 2) {
      const R = pick(r, [6, 9, 12]), a = pick(r, [60, 90, 120, 180]);
      return mk(`A garden sprinkler sprays water up to ${R} m and sweeps through an angle of ${a}°. What area does it water?`, piFrac(R * R * a, 360) + " m²", [piFrac(R * R * a, 180) + " m²", piFrac(2 * R * a, 360) + " m²", piFrac(R * R, 1) + " m²"]);
    }
    const R = pick(r, [6, 9, 12]), a = pick(r, [60, 90, 120]);
    return mk(`A paper fan is a sector of a circle with radius ${R} cm and angle ${a}°. What is the total length of its edge (the arc plus the two straight sides)?`, `${piFrac(2 * R * a, 360)} + ${2 * R} cm`, [`${piFrac(R * a, 360)} + ${2 * R} cm`, `${piFrac(2 * R * a, 360)} + ${R} cm`, `${piFrac(R * R * a, 360)} + ${2 * R} cm`]);
  },
  wp_circ_pipe(r, lv) {
    const [a, d, R] = pick(r, [[3, 4, 5], [4, 3, 5], [12, 5, 13], [5, 12, 13], [8, 6, 10], [6, 8, 10], [15, 8, 17]] as [number, number, number][]);
    if (lv === 1) return mk(`A round water pipe has a radius of ${R} cm. The water surface is a chord ${2 * a} cm long. How far is the water surface from the centre of the pipe?`, `${d} cm`, [`${R - a} cm`, `${a} cm`, `${R + d} cm`]);
    if (lv === 2) return mk(`A round pipe has a radius of ${R} cm and its water surface is ${2 * a} cm wide. The water is less than half-full. How deep is the water at its deepest point?`, `${R - d} cm`, [`${R + d} cm`, `${d} cm`, `${2 * a} cm`]);
    return mk(`A bridge arch is part of a circle. Its span (chord) is ${2 * a} m and its height above the span is ${R - d} m. What is the radius of the circle?`, `${R} m`, [`${a + (R - d)} m`, `${2 * a} m`, `${R - d} m`]);
  },
  wp_circ_angle_view(r, lv) {
    if (lv === 1) {
      const c = pick(r, [60, 80, 100, 120]);
      return mk(`A circular stage has two lights at points A and B. A camera on the edge of the stage sees A and B with the centre angle AOB = ${c}°. What angle does the camera see between A and B?`, `${c / 2}°`, [`${c}°`, `${2 * c}°`, `${180 - c}°`]);
    }
    if (lv === 2) {
      const a = pick(r, [30, 40, 50, 35]);
      return mk(`A goalkeeper standing on the circle sees the two goalposts at an angle of ${a}°. What angle do the posts make at the centre of the circle?`, `${2 * a}°`, [`${a}°`, `${a / 2}°`, `${180 - a}°`]);
    }
    const A = pick(r, [60, 70, 80, 95, 100]);
    return mk(`A quadrilateral flower bed ABCD has all four corners on a circular path. Angle A is ${A}°. What is angle C?`, `${180 - A}°`, [`${A}°`, `${360 - A}°`, `${90 - A / 2}°`]);
  },
  wp_circ_tangent(r, lv) {
    const [R, t, d] = pick(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]] as [number, number, number][]);
    if (lv === 1) return mk(`A round pond has a radius of ${R} m. A stake P is ${d} m from the centre of the pond. A rope is pulled from P to touch the pond at a single point (a tangent). How long is the rope?`, `${t} m`, [`${d - R} m`, `${d + R} m`, `${R} m`]);
    if (lv === 2) return mk(`From a stake P that is ${d} m from the centre of a round pond (radius ${R} m), two ropes are stretched so that each just touches the pond. How much rope is used in total?`, `${2 * t} m`, [`${t} m`, `${2 * d} m`, `${2 * (d - R)} m`]);
    const [a, b, c] = pick(r, T3), k = ri(r, 1, 3);
    return mk(`A right-angled triangular park has legs of ${a * k} m and ${b * k} m and a hypotenuse of ${c * k} m. What is the radius of the largest circular fountain that fits inside and touches all three sides?`, `${f(((a + b - c) * k) / 2)} m`, [`${f(((a + b + c) * k) / 2)} m`, `${f((a + b) * k)} m`, `${f((c * k) / 2)} m`]);
  },
  wp_circ_position(r, lv) {
    if (lv === 1) {
      const R = ri(r, 3, 6), d = R + ri(r, 1, 4);
      return mk(`A circular fountain has a radius of ${R} m. A straight footpath passes ${d} m from its centre. What is the relationship between the path and the fountain?`, "The path does not touch the fountain", ["The path is a tangent to the fountain", "The path cuts through the fountain", "The path passes through the centre"]);
    }
    const [R, d, half] = pick(r, [[50, 40, 30], [13, 5, 12], [10, 6, 8], [5, 3, 4]] as [number, number, number][]);
    if (lv === 2) return mk(`A radar has a range of ${R} km. A ship sails along a straight line that passes ${d} km from the radar. How long is the part of its path inside the radar's range?`, `${2 * half} km`, [`${half} km`, `${2 * R} km`, `${R - d} km`]);
    const v = pick(r, [60, 90, 120].filter((x) => (2 * half * 60) % x === 0));
    return mk(`A radar has a range of ${R} km. A ship sails at ${v} km/h along a straight line passing ${d} km from the radar. For how many minutes is it detected?`, `${(2 * half * 60) / v} min`, [`${(half * 60) / v} min`, `${(2 * R * 60) / v} min`, `${(2 * half) / v} min`]);
  },
  wp_circ_polygon(r, lv) {
    if (lv === 1) {
      const n = pick(r, [5, 6, 8, 9, 10, 12]);
      return mk(`A carousel has ${n} horses placed at equal spacing around a circle. What is the angle between neighbouring horses, seen from the centre?`, `${360 / n}°`, [`${180 / n}°`, `${((n - 2) * 180) / n}°`, `${720 / n}°`]);
    }
    if (lv === 2) {
      const R = ri(r, 2, 9);
      return mk(`A regular hexagonal garden has its six corners on a circle of radius ${R} m. How long is its perimeter?`, `${6 * R} m`, [`${3 * R} m`, `${6 * R * R} m`, `${12 * R} m`]);
    }
    const R = ri(r, 3, 9);
    return mk(`A circular rug has a radius of ${R} m. What is the area of the largest square table that fits on top of it with all four corners on the edge of the rug?`, m2(2 * R * R), [m2(R * R), m2(4 * R * R), m2(R * R * 3)]);
  },

  // =============== projections and views ===============
  wp_lamp_post(r, lv) {
    const [H, h] = lv === 1 ? ([6, 1.5] as [number, number]) : pick(r, [[6, 1.5], [5, 2], [8, 2], [9, 3], [6, 2]] as [number, number][]);
    const gap = H - h;
    let d = 6, x = (h * d) / gap;
    for (let k = 0; k < 30; k++) {
      d = ri(r, 3, 14);
      x = (h * d) / gap;
      if (Number.isInteger(x * 2) && (lv === 1 ? d % 2 === 0 : true)) break;
    }
    if (lv === 1) { d = 6; x = (h * d) / gap; }
    const base = `A street lamp is ${H} m above the ground. A ${h} m tall person stands ${d} m from the foot of the lamp post.`;
    if (lv < 3) return mk(`${base} How long is the person's shadow?`, `${f(x)} m`, [`${f(h)} m`, `${f(d)} m`, `${f((h * d) / H)} m`]);
    return mk(`${base} How far is the tip of the shadow from the foot of the lamp post?`, `${f(d + x)} m`, [`${f(x)} m`, `${f(d)} m`, `${f(d + h)} m`]);
  },
  wp_views(r, lv) {
    if (lv === 1) {
      const cases: [string, string, string][] = [
        ["a tin of beans (a cylinder)", "from the top", "a circle"], ["a tin of beans (a cylinder)", "from the front", "a rectangle"],
        ["a party hat (a cone)", "from the front", "a triangle"], ["a party hat (a cone)", "from directly above", "a circle with a dot in the centre"],
        ["a dice (a cube)", "from any side", "a square"], ["a basketball (a sphere)", "from any direction", "a circle"],
        ["a brick (a cuboid)", "from the top", "a rectangle"],
      ];
      const [item, view, ans] = pick(r, cases);
      const all = ["a circle", "a rectangle", "a triangle", "a square", "a circle with a dot in the centre"].filter((x) => x !== ans && !(ans === "a circle" && x.startsWith("a circle with")) && !(ans.startsWith("a circle with") && x === "a circle"));
      return mk(`What shape do you see when you look at ${item} ${view}?`, ans, all);
    }
    const a = ri(r, 2, 4), b = ri(r, 2, 5);
    if (lv === 2) return mk(`A model is built from cubes. From above you see a ${a} × ${b} rectangle of squares, and every column is just 1 cube high. How many cubes are in the model?`, `${a * b}`, [`${a + b}`, `${2 * a * b}`, `${a * b + 1}`]);
    const H = pick(r, [2, 3]);
    if (r() < 0.5) return mk(`From above, a cube model looks like a ${a} × ${b} rectangle of squares. From the front it is ${H} cubes tall. What is the smallest number of cubes it could contain?`, `${a * b + H - 1}`, [`${a * b}`, `${a * b * H}`, `${a * b + H}`]);
    return mk(`From above, a cube model looks like a ${a} × ${b} rectangle of squares. From the front it is ${H} cubes tall. What is the largest number of cubes it could contain?`, `${a * b * H}`, [`${a * b * H - 1}`, `${a * b + H}`, `${a * b}`]);
  },
  wp_cuboid_views(r, lv) {
    if (lv === 1) {
      const e = ri(r, 2, 9);
      return mk(`A cube has edges of ${e} cm. What is the area of its front view?`, `${e * e} cm²`, [`${6 * e * e} cm²`, `${4 * e} cm²`, `${e * e * e} cm²`]);
    }
    const dims = (): [number, number, number] => {
      for (;;) {
        const l = ri(r, 2, 7), w = ri(r, 2, 7), h = ri(r, 2, 7);
        if (l !== w && w !== h && l !== h) return [l, w, h];
      }
    };
    const [l, w, h] = dims();
    if (lv === 2) {
      const [name, area, others] = pick(r, [["top view", l * w, [l * h, w * h]], ["front view", l * h, [l * w, w * h]], ["left view", w * h, [l * w, l * h]]] as [string, number, number[]][]);
      return mk(`A box measures ${l} cm long, ${w} cm wide and ${h} cm tall. What is the area of its ${name}?`, `${area} cm²`, [`${others[0]} cm²`, `${others[1]} cm²`, `${l * w * h} cm²`]);
    }
    return mk(`A cuboid's top view has an area of ${l * w} cm², its front view ${l * h} cm² and its left view ${w * h} cm². What is its volume?`, `${l * w * h} cm³`, [`${l * w + l * h + w * h} cm³`, `${2 * l * w * h} cm³`, `${l * w * h + l} cm³`]);
  },
};

/** Names used by the lesson files. */
export const WP_NAMES = Object.keys(WORD_PROBLEMS);
