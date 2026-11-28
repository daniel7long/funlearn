// A small 2D block-world game engine (Minecraft-style, side view).
// Survival: gather, craft, build a shelter and fight zombies. Creative: fly, invulnerable, free building.
import { mulberry32 } from "../lib/questions";

export type Mode = "survival" | "creative";
export const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, LOG = 4, LEAVES = 5, PLANK = 6, COAL = 7, BEDROCK = 8, GLASS = 9, BRICK = 10, SAND = 11, GOLD = 12;

interface BlockDef { name: string; hard: number; solid: boolean; drop: number; stone?: boolean }
export const BLOCKS: Record<number, BlockDef> = {
  [GRASS]: { name: "Grass", hard: 0.5, solid: true, drop: DIRT },
  [DIRT]: { name: "Dirt", hard: 0.5, solid: true, drop: DIRT },
  [STONE]: { name: "Stone", hard: 1.6, solid: true, drop: STONE, stone: true },
  [LOG]: { name: "Log", hard: 1.0, solid: true, drop: LOG },
  [LEAVES]: { name: "Leaves", hard: 0.2, solid: false, drop: AIR },
  [PLANK]: { name: "Planks", hard: 0.8, solid: true, drop: PLANK },
  [COAL]: { name: "Coal", hard: 2.0, solid: true, drop: COAL, stone: true },
  [BEDROCK]: { name: "Bedrock", hard: Infinity, solid: true, drop: AIR },
  [GLASS]: { name: "Glass", hard: 0.3, solid: true, drop: GLASS },
  [BRICK]: { name: "Brick", hard: 1.5, solid: true, drop: BRICK, stone: true },
  [SAND]: { name: "Sand", hard: 0.4, solid: true, drop: SAND },
  [GOLD]: { name: "Gold", hard: 2.0, solid: true, drop: GOLD, stone: true },
};
export const COLORS: Record<number, string> = {
  [GRASS]: "#5cb85c", [DIRT]: "#9a6a3d", [STONE]: "#8b9199", [LOG]: "#7a4f27", [LEAVES]: "#2f9e44", [PLANK]: "#d9a566",
  [COAL]: "#8b9199", [BEDROCK]: "#2b2b33", [GLASS]: "#bfe8ff", [BRICK]: "#d2573a", [SAND]: "#efdc9a", [GOLD]: "#ffc83d",
};
export const CREATIVE_HOTBAR = [GRASS, DIRT, STONE, LOG, LEAVES, PLANK, GLASS, BRICK, SAND, GOLD];
export const SURVIVAL_HOTBAR = [DIRT, STONE, LOG, PLANK, COAL, GLASS, SAND, BRICK, GRASS, GOLD];

export interface Recipe { id: string; name: string; desc: string; cost: Partial<Record<number, number>>; give?: [number, number]; tool?: "pickWood" | "pickStone" | "swordWood" | "swordStone"; shelter?: boolean }
export const RECIPES: Recipe[] = [
  { id: "planks", name: "Planks ×4", desc: "1 log", cost: { [LOG]: 1 }, give: [PLANK, 4] },
  { id: "pickWood", name: "Wooden pickaxe", desc: "3 planks", cost: { [PLANK]: 3 }, tool: "pickWood" },
  { id: "swordWood", name: "Wooden sword", desc: "2 planks", cost: { [PLANK]: 2 }, tool: "swordWood" },
  { id: "pickStone", name: "Stone pickaxe", desc: "2 planks + 3 stone", cost: { [PLANK]: 2, [STONE]: 3 }, tool: "pickStone" },
  { id: "swordStone", name: "Stone sword", desc: "1 plank + 2 stone", cost: { [PLANK]: 1, [STONE]: 2 }, tool: "swordStone" },
  { id: "glass", name: "Glass ×2", desc: "2 sand", cost: { [SAND]: 2 }, give: [GLASS, 2] },
  { id: "shelter", name: "Instant shelter", desc: "16 planks", cost: { [PLANK]: 16 }, shelter: true },
];

export interface HudState {
  mode: Mode; hp: number; maxHp: number; night: boolean; clock: number;
  inv: Record<number, number>; tools: { pick: number; sword: number };
  hotbar: number[]; selected: number; flying: boolean; msg: string; zombies: number; crystals: number;
  nearCrystal: boolean; crystalHint: { dir: number; dist: number } | null; touchMode: "mine" | "place";
}

interface Zombie { x: number; y: number; vx: number; vy: number; hp: number; cd: number; face: number }
interface Crystal { x: number; y: number; t: number }

const W = 200, H = 64, DAY = 160;
const PW = 0.7, PH = 1.7;

export class Game {
  private ctx: CanvasRenderingContext2D;
  private grid = new Uint8Array(W * H);
  private rnd: () => number;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private keys = new Set<string>();
  private mouse = { x: 0, y: 0, down: false, right: false };
  private zombies: Zombie[] = [];
  private crystals: Crystal[] = [];
  private px = 0; private py = 0; private vx = 0; private vy = 0; private onGround = false; private face = 1;
  private hp = 20; private hurtCd = 0; private regen = 0;
  private inv: Record<number, number> = {};
  private tools = { pick: 0, sword: 0 };
  private selected = 0;
  private flying: boolean;
  private time = 0.05; // fraction of the day
  private msg = ""; private msgT = 0;
  private mining: { x: number; y: number; p: number } | null = null;
  private camX = 0; private camY = 0;
  private spawnT = 0; private crystalT = 1; private punchCd = 0;
  private touchMode: "mine" | "place" = "mine";
  paused = true;
  private ended = false;
  private ts = 36;
  private resizeObs: ResizeObserver | null = null;
  private stars: [number, number, number][] = [];
  private spawnX = 0; private spawnY = 0;

  constructor(private canvas: HTMLCanvasElement, public mode: Mode, seed: number, private onHud: (s: HudState) => void, private onCrystal: () => void) {
    this.ctx = canvas.getContext("2d")!;
    this.rnd = mulberry32(seed);
    this.flying = mode === "creative";
    this.generate();
    this.stars = Array.from({ length: 70 }, () => [this.rnd(), this.rnd() * 0.6, 0.5 + this.rnd() * 1.5]);
    const sx = Math.floor(W / 2);
    this.px = sx + 0.5; this.py = this.surface(sx) - PH - 0.01;
    this.spawnX = this.px; this.spawnY = this.py;
    this.camX = this.px; this.camY = this.py;
    if (mode === "survival") this.say("Gather logs from trees and craft tools before night falls!", 6);
    else this.say("Creative mode: fly with WASD, build anything. Answer crystals to win!", 6);
  }

  // ---------- world ----------
  private get(x: number, y: number) { return x < 0 || x >= W || y < 0 || y >= H ? (y >= H ? BEDROCK : AIR) : this.grid[y * W + x]; }
  private set(x: number, y: number, b: number) { if (x >= 0 && x < W && y >= 0 && y < H) this.grid[y * W + x] = b; }
  private solid(x: number, y: number) { const b = this.get(x, y); return b !== AIR && BLOCKS[b]?.solid; }
  /** Top of the real ground (ignores trees) at column x, nudged sideways so the spot above it is free of trunks. */
  private groundX(x: number): number {
    for (let i = 0; i < 8; i++) {
      const gx = Math.max(2, Math.min(W - 3, x + i));
      const above = this.get(gx, this.ground(gx) - 1);
      if (above === AIR) return gx;
    }
    return x;
  }
  private ground(x: number) { for (let y = 0; y < H; y++) { const b = this.get(x, y); if (b !== AIR && b !== LEAVES && b !== LOG) return y; } return H - 1; }
  private surface(x: number) { for (let y = 0; y < H; y++) if (this.solid(x, y)) return y; return H - 1; }

  private generate() {
    const ph = [this.rnd() * 6, this.rnd() * 6, this.rnd() * 6];
    const hts: number[] = [];
    for (let x = 0; x < W; x++) {
      const h = 28 + Math.sin(x * 0.045 + ph[0]) * 4 + Math.sin(x * 0.11 + ph[1]) * 2.2 + Math.sin(x * 0.23 + ph[2]) * 0.8;
      hts.push(Math.round(h));
    }
    // flatten the spawn area
    for (let x = W / 2 - 6; x <= W / 2 + 6; x++) hts[x] = hts[W / 2];
    for (let x = 0; x < W; x++) {
      const top = hts[x];
      for (let y = top; y < H; y++) {
        let b = STONE;
        if (y === top) b = GRASS;
        else if (y < top + 4) b = DIRT;
        else if (y > top + 5 && this.rnd() < 0.045) b = COAL;
        else if (y > top + 14 && this.rnd() < 0.004) b = GOLD;
        if (y === H - 1) b = BEDROCK;
        this.set(x, y, b);
      }
    }
    // a few sand patches
    for (let i = 0; i < 5; i++) {
      const cx = 10 + Math.floor(this.rnd() * (W - 20));
      if (Math.abs(cx - W / 2) < 8) continue;
      for (let x = cx - 3; x <= cx + 3; x++) for (let y = hts[x]; y < hts[x] + 3; y++) this.set(x, y, SAND);
    }
    // trees
    let x = 6;
    while (x < W - 6) {
      if (this.rnd() < 0.5 && !(Math.abs(x - W / 2) < 3)) {
        const top = hts[x], hgt = 4 + Math.floor(this.rnd() * 2);
        for (let k = 1; k <= hgt; k++) this.set(x, top - k, LOG);
        for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 1; dy++) {
          if (Math.abs(dx) + Math.abs(dy) < 4 && this.get(x + dx, top - hgt + dy) === AIR) this.set(x + dx, top - hgt + dy, LEAVES);
        }
        x += 5 + Math.floor(this.rnd() * 5);
      } else x += 2;
    }
  }

  // ---------- public controls ----------
  start() {
    this.paused = false;
    this.last = performance.now();
    this.resize();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(this.canvas.parentElement!);
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      if (!this.paused && !this.ended) this.update(dt);
      this.draw();
      this.acc += dt;
      if (this.acc > 0.12) { this.acc = 0; this.emit(); }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() { cancelAnimationFrame(this.raf); this.resizeObs?.disconnect(); }
  finish() { this.ended = true; this.emit(); }
  clearInput() { this.keys.clear(); this.mouse.down = false; this.mouse.right = false; this.mining = null; }
  setKey(k: string, down: boolean) { if (down) this.keys.add(k); else this.keys.delete(k); }
  keyDown(code: string) {
    this.keys.add(code);
    if (/^Digit[0-9]$/.test(code)) { const n = (Number(code.slice(5)) + 9) % 10; this.selected = Math.min(n, this.hotbar().length - 1); }
    if (code === "KeyF" && this.mode === "creative") { this.flying = !this.flying; this.say(this.flying ? "Flying" : "Walking", 1.5); }
  }
  keyUp(code: string) { this.keys.delete(code); }
  select(i: number) { this.selected = i; }
  scroll(d: number) { const n = this.hotbar().length; this.selected = (this.selected + (d > 0 ? 1 : -1) + n) % n; }
  setTouchMode(m: "mine" | "place") { this.touchMode = m; }
  pointer(type: string, x: number, y: number, button: number) {
    this.mouse.x = x; this.mouse.y = y;
    if (type === "down") {
      if (this.paused) return;
      const right = button === 2 || (button === 0 && this.touchMode === "place");
      if (right) { this.mouse.right = true; this.placeAt(); } else { this.mouse.down = true; this.attack(); }
    } else if (type === "up") { this.mouse.down = false; this.mouse.right = false; this.mining = null; }
  }
  hotbar() { return this.mode === "creative" ? CREATIVE_HOTBAR : SURVIVAL_HOTBAR; }

  craft(id: string) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r || this.mode !== "survival") return;
    for (const [k, v] of Object.entries(r.cost)) if ((this.inv[Number(k)] ?? 0) < (v as number)) return this.say("Not enough materials.", 1.5);
    if (r.tool === "pickWood" && this.tools.pick >= 1) return this.say("You already have a better pickaxe.", 1.5);
    if (r.tool === "pickStone" && this.tools.pick >= 2) return this.say("You already have a stone pickaxe.", 1.5);
    if (r.tool === "swordWood" && this.tools.sword >= 1) return this.say("You already have a sword.", 1.5);
    if (r.tool === "swordStone" && this.tools.sword >= 2) return this.say("You already have a stone sword.", 1.5);
    for (const [k, v] of Object.entries(r.cost)) this.inv[Number(k)] -= v as number;
    if (r.give) this.inv[r.give[0]] = (this.inv[r.give[0]] ?? 0) + r.give[1];
    if (r.tool === "pickWood") this.tools.pick = 1;
    if (r.tool === "pickStone") this.tools.pick = 2;
    if (r.tool === "swordWood") this.tools.sword = 1;
    if (r.tool === "swordStone") this.tools.sword = 2;
    if (r.shelter) this.buildShelter();
    this.say(`Crafted: ${r.name}`, 2);
    this.emit();
  }

  /** Called after the player answers a question in the quiz window. */
  answered(correct: boolean) {
    if (this.mode === "survival") {
      if (correct) {
        const give = [LOG, PLANK, STONE, COAL, SAND];
        for (let i = 0; i < 3; i++) { const b = give[Math.floor(this.rnd() * give.length)]; this.inv[b] = (this.inv[b] ?? 0) + 2; }
        this.hp = Math.min(20, this.hp + 6);
        this.say("Correct! Resources and health restored.", 2.5);
      } else {
        this.hp = Math.max(2, this.hp - 3);
        for (let i = 0; i < 2; i++) this.spawnZombie(true);
        this.say("Not quite — monsters were drawn by the noise!", 3);
      }
    } else this.say(correct ? "Correct!" : "Not quite — keep going!", 2);
    this.emit();
  }
  /** Drop the nearest crystal (the one the player just used). */
  consumeCrystal() {
    let bi = -1, bd = 1e9;
    this.crystals.forEach((c, i) => { const d = Math.hypot(c.x - this.px, c.y - (this.py + PH / 2)); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0 && bd < 3) this.crystals.splice(bi, 1);
    this.crystalT = 2;
  }
  say(m: string, secs: number) { this.msg = m; this.msgT = secs; }

  // ---------- game logic ----------
  private emit() {
    const night = this.isNight();
    this.onHud({
      mode: this.mode, hp: Math.ceil(this.hp), maxHp: 20, night, clock: this.time, inv: { ...this.inv }, tools: { ...this.tools },
      hotbar: this.hotbar(), selected: this.selected, flying: this.flying, msg: this.msgT > 0 ? this.msg : "",
      zombies: this.zombies.length, crystals: this.crystals.length, nearCrystal: this.nearCrystal() !== null, crystalHint: this.crystalHint(), touchMode: this.touchMode,
    });
  }
  private isNight() { return this.time > 0.62 && this.time < 0.97; }
  private daylight() {
    const t = this.time;
    if (t < 0.55) return 1;
    if (t < 0.68) return 1 - (t - 0.55) / 0.13 * 0.85;
    if (t < 0.93) return 0.15;
    return 0.15 + (t - 0.93) / 0.07 * 0.85;
  }
  private crystalHint() {
    let best: Crystal | null = null, bd = 1e9;
    for (const c of this.crystals) { const d = Math.abs(c.x - this.px); if (d < bd) { bd = d; best = c; } }
    return best ? { dir: Math.sign(best.x - this.px), dist: Math.round(bd) } : null;
  }
  private nearCrystal() {
    for (const c of this.crystals) if (Math.hypot(c.x - this.px, c.y - (this.py + PH / 2)) < 1.6) return c;
    return null;
  }

  private collide(e: { x: number; y: number }, w: number, h: number): boolean {
    for (let ty = Math.floor(e.y); ty <= Math.floor(e.y + h - 0.001); ty++)
      for (let tx = Math.floor(e.x - w / 2); tx <= Math.floor(e.x + w / 2 - 0.001); tx++) if (this.solid(tx, ty)) return true;
    return false;
  }
  private moveBody(e: { x: number; y: number; vx: number; vy: number }, w: number, h: number, dt: number) {
    let grounded = false;
    e.x += e.vx * dt;
    if (this.collide(e, w, h)) { e.x -= e.vx * dt; e.vx = 0; }
    e.y += e.vy * dt;
    if (this.collide(e, w, h)) {
      e.y -= e.vy * dt;
      // step precisely to the surface
      const step = Math.sign(e.vy) * 0.02;
      for (let i = 0; i < 100 && !this.collide({ x: e.x, y: e.y + step }, w, h); i++) e.y += step;
      if (e.vy > 0) grounded = true;
      e.vy = 0;
    }
    return grounded;
  }

  private update(dt: number) {
    this.time = (this.time + dt / DAY) % 1;
    if (this.msgT > 0) this.msgT -= dt;
    const k = this.keys;
    const left = k.has("KeyA") || k.has("ArrowLeft"), right = k.has("KeyD") || k.has("ArrowRight");
    const up = k.has("KeyW") || k.has("ArrowUp") || k.has("Space"), down = k.has("KeyS") || k.has("ArrowDown") || k.has("ShiftLeft");
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    if (dir) this.face = dir;
    if (this.flying) {
      const sp = 8;
      this.vx = dir * sp;
      this.vy = ((down ? 1 : 0) - (up ? 1 : 0)) * sp;
    } else {
      this.vx = dir * 4.4;
      this.vy = Math.min(26, this.vy + 32 * dt);
      if (up && this.onGround) { this.vy = -11.2; this.onGround = false; }
    }
    const body = { x: this.px, y: this.py, vx: this.vx, vy: this.vy };
    const g = this.moveBody(body, PW, PH, dt);
    const impact = this.vy;
    this.px = Math.max(1, Math.min(W - 1, body.x)); this.py = Math.max(0, body.y); this.vx = body.vx; this.vy = body.vy;
    if (!this.flying) {
      if (g && impact > 20 && this.mode === "survival") this.hurt((impact - 20) * 0.9, false);
      this.onGround = g;
    }
    if (this.py > H + 5) this.die();

    // mining / building while mouse held
    this.punchCd -= dt;
    if (this.mouse.down) this.mineStep(dt);
    else this.mining = null;
    if (this.mouse.right && this.mode === "creative") this.placeAt(true);

    // crystals
    this.crystalT -= dt;
    this.crystals.forEach((c) => (c.t += dt));
    if (this.crystalT <= 0 && this.crystals.length < 3) {
      const dx = (this.rnd() < 0.5 ? -1 : 1) * (5 + this.rnd() * 9);
      const cx = this.groundX(Math.max(2, Math.min(W - 3, Math.floor(this.px + dx))));
      this.crystals.push({ x: cx + 0.5, y: this.ground(cx) - 1.2 - this.rnd() * (this.flying ? 4 : 0), t: this.rnd() * 6 });
      this.crystalT = 4;
    }
    if (this.nearCrystal()) { this.paused = true; this.emit(); this.onCrystal(); }

    if (this.mode === "survival") this.updateSurvival(dt);
  }

  private updateSurvival(dt: number) {
    this.hurtCd -= dt;
    this.regen += dt;
    if (this.regen > 5 && this.hp < 20) { this.hp = Math.min(20, this.hp + dt * 0.8); }
    // spawn at night
    this.spawnT -= dt;
    if (this.isNight() && this.spawnT <= 0 && this.zombies.length < 5) { this.spawnZombie(false); this.spawnT = 3.5; }
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      z.cd -= dt;
      const dx = this.px - z.x;
      const dir = Math.abs(dx) < 0.3 ? 0 : Math.sign(dx);
      if (dir) z.face = dir;
      if (z.cd <= 0) z.vx = dir * 1.9;
      z.vy = Math.min(26, z.vy + 32 * dt);
      const blockedAhead = this.solid(Math.floor(z.x + dir * 0.6), Math.floor(z.y + 1.2));
      const g = this.moveBody(z, 0.7, 1.7, dt);
      if (g && blockedAhead && dir) z.vy = -9.5;
      if (z.cd > 0) z.vx *= 0.9;
      // burn in daylight
      if (!this.isNight() && this.daylight() > 0.8) z.hp -= dt * 1.5;
      if (z.hp <= 0 || z.y > H) { this.zombies.splice(i, 1); continue; }
      // hit player
      if (Math.abs(z.x - this.px) < 0.7 && Math.abs(z.y - this.py) < 1.5 && this.hurtCd <= 0) {
        this.hurt(3, true);
        this.vx += Math.sign(this.px - z.x) * 6; this.vy = -6;
        z.cd = 0.6; z.vx = -Math.sign(this.px - z.x) * 3;
      }
    }
  }

  private spawnZombie(near: boolean) {
    const side = this.rnd() < 0.5 ? -1 : 1;
    const x = this.groundX(Math.max(2, Math.min(W - 3, Math.floor(this.px + side * (near ? 8 + this.rnd() * 4 : 14 + this.rnd() * 6)))));
    this.zombies.push({ x: x + 0.5, y: this.ground(x) - 1.75, vx: 0, vy: 0, hp: 6, cd: 0, face: -side });
  }
  private hurt(n: number, knock: boolean) {
    if (this.mode !== "survival") return;
    this.hp -= n; this.hurtCd = 0.8; this.regen = 0;
    if (knock) this.say("Ouch! A zombie hit you.", 1.2);
    if (this.hp <= 0) this.die();
  }
  private die() {
    this.say("You were knocked out! Respawning… half your items were lost.", 4);
    for (const k of Object.keys(this.inv)) this.inv[Number(k)] = Math.floor(this.inv[Number(k)] / 2);
    this.hp = 20; this.px = this.spawnX; this.py = this.spawnY; this.vx = this.vy = 0;
    this.zombies = [];
  }

  // ---------- interaction ----------
  private tileAt() {
    const wx = (this.mouse.x - this.canvas.clientWidth / 2) / this.ts + this.camX;
    const wy = (this.mouse.y - this.canvas.clientHeight / 2) / this.ts + this.camY;
    return { tx: Math.floor(wx), ty: Math.floor(wy), wx, wy };
  }
  private inReach(tx: number, ty: number) { return Math.hypot(tx + 0.5 - this.px, ty + 0.5 - (this.py + PH / 2)) <= (this.mode === "creative" ? 9 : 5.5); }

  private attack() {
    if (this.mode !== "survival") return;
    const { wx, wy } = this.tileAt();
    for (const z of this.zombies) {
      if (Math.abs(wx - z.x) < 0.8 && wy > z.y - 0.2 && wy < z.y + 1.9 && Math.hypot(z.x - this.px, z.y - this.py) < 3.2 && this.punchCd <= 0) {
        z.hp -= [1.5, 3, 5][this.tools.sword]; z.cd = 0.5; z.vx = Math.sign(z.x - this.px) * 6; z.vy = -4;
        this.punchCd = 0.35;
        return;
      }
    }
  }
  private mineStep(dt: number) {
    if (this.paused) return;
    const { tx, ty } = this.tileAt();
    const b = this.get(tx, ty);
    if (b === AIR || !BLOCKS[b] || !this.inReach(tx, ty) || BLOCKS[b].hard === Infinity) { this.mining = null; return; }
    if (!this.mining || this.mining.x !== tx || this.mining.y !== ty) this.mining = { x: tx, y: ty, p: 0 };
    const def = BLOCKS[b];
    const mult = this.mode === "creative" ? 50 : def.stone ? [1, 2.5, 4.5][this.tools.pick] : 1;
    this.mining.p += (dt * mult) / def.hard;
    if (this.mining.p >= 1) {
      if (this.mode === "survival" && def.drop !== AIR) this.inv[def.drop] = (this.inv[def.drop] ?? 0) + 1;
      if (this.mode === "survival" && def.stone && this.tools.pick === 0 && b !== STONE) { /* hand-mined ore still drops */ }
      this.set(tx, ty, AIR);
      this.mining = null;
    }
  }
  private placeAt(continuous = false) {
    const { tx, ty } = this.tileAt();
    if (!this.inReach(tx, ty)) return;
    const cur = this.get(tx, ty);
    if (cur !== AIR && cur !== LEAVES) return;
    const item = this.hotbar()[this.selected];
    if (this.mode === "survival" && (this.inv[item] ?? 0) <= 0) return this.say("You don't have that block yet.", 1.2);
    // do not place inside the player
    if (BLOCKS[item]?.solid && tx + 1 > this.px - PW / 2 && tx < this.px + PW / 2 && ty + 1 > this.py && ty < this.py + PH && !(this.flying && continuous)) return;
    this.set(tx, ty, item);
    if (this.mode === "survival") this.inv[item] -= 1;
  }
  private buildShelter() {
    const cx = Math.floor(this.px), fy = Math.floor(this.py + PH - 0.01);
    for (let dx = -3; dx <= 3; dx++) {
      for (let dy = -3; dy <= 1; dy++) {
        const x = cx + dx, y = fy + dy;
        const wall = Math.abs(dx) === 3 || dy === -3 || dy === 1;
        if (dy === 1 && this.get(x, y) !== AIR && this.get(x, y) !== LEAVES) continue;
        if (this.get(x, y) === BEDROCK) continue;
        if (wall) this.set(x, y, dy === -1 && Math.abs(dx) === 3 && dx > 0 ? GLASS : PLANK);
        else this.set(x, y, AIR);
      }
    }
    this.py = fy - PH + 0.99;
  }

  // ---------- rendering ----------
  private resize() {
    const p = this.canvas.parentElement!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = p.clientWidth * dpr; this.canvas.height = p.clientHeight * dpr;
    this.canvas.style.width = p.clientWidth + "px"; this.canvas.style.height = p.clientHeight + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ts = Math.max(26, Math.min(48, Math.round(p.clientHeight / 15)));
  }
  private hash(x: number, y: number) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  private draw() {
    const c = this.ctx, w = this.canvas.clientWidth, h = this.canvas.clientHeight, ts = this.ts;
    const dl = this.daylight();
    // sky
    const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const top = lerp([8, 14, 40], [96, 190, 255], dl), bot = lerp([30, 42, 86], [214, 240, 255], dl);
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, `rgb(${top})`); grd.addColorStop(1, `rgb(${bot})`);
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
    if (dl < 0.6) { c.fillStyle = `rgba(255,255,255,${(0.6 - dl) * 1.4})`; for (const [sx, sy, sr] of this.stars) c.fillRect(sx * w, sy * h, sr, sr); }
    // sun / moon
    const ang = this.time * Math.PI * 2;
    const sx = w / 2 + Math.cos(ang - Math.PI / 2) * w * 0.42, sy = h * 0.75 - Math.sin(ang - Math.PI / 2) * h * 0.6;
    c.fillStyle = "#ffb11f"; c.beginPath(); c.arc(sx, sy, 26, 0, 7); c.fill();
    c.fillStyle = "#e8ecff"; c.beginPath(); c.arc(w - sx, h * 1.5 - sy, 20, 0, 7); c.fill();
    // clouds
    c.fillStyle = `rgba(255,255,255,${0.15 + dl * 0.6})`;
    for (let i = 0; i < 6; i++) { const cx = ((i * 260 + this.time * 3000 - this.camX * ts * 0.1) % (w + 240)) - 120; c.fillRect(cx, 40 + (i % 3) * 38, 110, 22); c.fillRect(cx + 20, 28 + (i % 3) * 38, 60, 16); }

    // camera
    this.camX += (this.px - this.camX) * 0.15; this.camY += (this.py + PH / 2 - this.camY) * 0.15;
    const ox = w / 2 - this.camX * ts, oy = h / 2 - this.camY * ts;
    const x0 = Math.max(0, Math.floor(-ox / ts)), x1 = Math.min(W - 1, Math.ceil((w - ox) / ts));
    const y0 = Math.max(0, Math.floor(-oy / ts)), y1 = Math.min(H - 1, Math.ceil((h - oy) / ts));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const b = this.grid[y * W + x];
      if (b === AIR) continue;
      this.drawBlock(b, ox + x * ts, oy + y * ts, ts, x, y, y > 0 && this.get(x, y - 1) === AIR);
    }
    // crystals
    for (const cr of this.crystals) this.drawCrystal(ox + cr.x * ts, oy + (cr.y + Math.sin(cr.t * 2) * 0.15) * ts, ts, cr.t);
    // zombies
    for (const z of this.zombies) this.drawZombie(z, ox, oy, ts);
    // player
    this.drawPlayer(ox + this.px * ts, oy + this.py * ts, ts);

    // hover & mining overlay
    const { tx, ty } = this.tileAt();
    if (!this.paused) {
      const ok = this.inReach(tx, ty);
      c.strokeStyle = ok ? "#ff7a00" : "rgba(255,255,255,0.35)"; c.lineWidth = 2;
      c.strokeRect(ox + tx * ts + 1, oy + ty * ts + 1, ts - 2, ts - 2);
    }
    if (this.mining) {
      const mx = ox + this.mining.x * ts, my = oy + this.mining.y * ts;
      c.fillStyle = `rgba(0,0,0,${this.mining.p * 0.5})`; c.fillRect(mx, my, ts, ts);
      c.strokeStyle = "rgba(0,0,0,0.6)"; c.lineWidth = 1; c.beginPath();
      const n = Math.floor(this.mining.p * 6);
      for (let i = 0; i < n; i++) { c.moveTo(mx + ts * (0.1 + 0.15 * i), my); c.lineTo(mx + ts * (0.3 + 0.1 * i), my + ts); }
      c.stroke();
    }
    // night tint
    if (dl < 1) { c.fillStyle = `rgba(6,10,40,${(1 - dl) * 0.38})`; c.fillRect(0, 0, w, h); }
    if (this.hurtCd > 0.4 && this.mode === "survival") { c.fillStyle = "rgba(255,40,40,0.25)"; c.fillRect(0, 0, w, h); }
  }

  private drawBlock(b: number, x: number, y: number, s: number, gx: number, gy: number, exposed: boolean) {
    const c = this.ctx, hs = this.hash(gx, gy);
    c.fillStyle = COLORS[b]; c.fillRect(x, y, s + 0.5, s + 0.5);
    const dot = (px: number, py: number, col: string, sz = s * 0.14) => { c.fillStyle = col; c.fillRect(x + px * s, y + py * s, sz, sz); };
    switch (b) {
      case GRASS: c.fillStyle = "#9a6a3d"; c.fillRect(x, y + s * 0.3, s + 0.5, s * 0.7); c.fillStyle = "#5cb85c"; c.fillRect(x, y, s + 0.5, s * 0.3); c.fillStyle = "#7ed07e"; c.fillRect(x, y, s + 0.5, s * 0.1); break;
      case DIRT: dot(0.2, 0.3, "#7c5230"); dot(0.6, 0.6, "#b17c4a"); dot(0.4, 0.8, "#7c5230"); break;
      case STONE: dot(0.15 + hs * 0.2, 0.2, "#6e757d"); dot(0.6, 0.55 + hs * 0.2, "#a4aab1"); dot(0.3, 0.75, "#6e757d"); break;
      case COAL: dot(0.2, 0.2, "#1d1d22", s * 0.22); dot(0.6, 0.5, "#1d1d22", s * 0.2); dot(0.3, 0.7, "#1d1d22", s * 0.16); break;
      case GOLD: dot(0.2, 0.2, "#fff2a8", s * 0.2); dot(0.6, 0.6, "#e0a000", s * 0.2); break;
      case LOG: c.fillStyle = "#5e3b1b"; c.fillRect(x + s * 0.2, y, s * 0.08, s); c.fillRect(x + s * 0.62, y, s * 0.08, s); c.fillStyle = "#936236"; c.fillRect(x + s * 0.4, y, s * 0.08, s); break;
      case LEAVES: c.globalAlpha = 0.92; dot(0.2, 0.2, "#237a37"); dot(0.6, 0.5, "#52c26a"); dot(0.35, 0.75, "#237a37"); c.globalAlpha = 1; break;
      case PLANK: c.fillStyle = "#b57f45"; c.fillRect(x, y + s * 0.48, s, 2); c.fillRect(x, y + s * 0.95, s, 2); c.fillStyle = "#e6b97d"; c.fillRect(x, y, s, 2); break;
      case BRICK: c.fillStyle = "#f0d9c5"; c.fillRect(x, y + s * 0.5, s, 2); c.fillRect(x + s * 0.5, y, 2, s * 0.5); c.fillRect(x + s * 0.25, y + s * 0.5, 2, s * 0.5); break;
      case GLASS: c.fillStyle = "rgba(255,255,255,0.65)"; c.fillRect(x + 3, y + 3, s * 0.3, 3); c.strokeStyle = "#7cc3ea"; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, s - 2, s - 2); break;
      case SAND: dot(0.3, 0.3, "#d6c37c"); dot(0.65, 0.65, "#fff3bd"); break;
      case BEDROCK: dot(0.2, 0.2, "#444"); dot(0.6, 0.6, "#1a1a20"); break;
    }
    if (!exposed && b !== GLASS && b !== LEAVES) { c.fillStyle = "rgba(0,0,0,0.06)"; c.fillRect(x, y, s, s); }
  }

  private drawPlayer(x: number, y: number, ts: number) {
    const c = this.ctx, f = this.face;
    const w = PW * ts, h = PH * ts, l = x - w / 2;
    const bob = !this.flying && this.onGround && Math.abs(this.vx) > 0.1 ? Math.sin(performance.now() / 90) * 3 : 0;
    c.fillStyle = "#38bdf8"; c.fillRect(l + 2, y + h * 0.62, w * 0.42, h * 0.38 + bob / 2); c.fillRect(l + w * 0.5, y + h * 0.62, w * 0.42, h * 0.38 - bob / 2); // legs
    c.fillStyle = "#ff7a00"; c.fillRect(l, y + h * 0.3, w, h * 0.34); // shirt
    c.fillStyle = "#ffcf9f"; c.fillRect(l + 1, y, w - 2, h * 0.32); // head
    c.fillStyle = "#4a2c12"; c.fillRect(l + 1, y, w - 2, h * 0.1);
    c.fillStyle = "#1f2a44"; c.fillRect(l + w / 2 + f * w * 0.18 - 2, y + h * 0.14, 4, 4);
    if (this.mode === "survival" && this.tools.sword) { c.fillStyle = this.tools.sword === 2 ? "#cfd6dd" : "#d9a566"; c.fillRect(l + w / 2 + f * w * 0.55, y + h * 0.28, 4 * f, -h * 0.28); }
    if (this.flying) { c.fillStyle = "rgba(255,255,255,0.7)"; c.fillRect(l - 7, y + h * 0.35, 7, h * 0.2); c.fillRect(l + w, y + h * 0.35, 7, h * 0.2); }
  }
  private drawZombie(z: Zombie, ox: number, oy: number, ts: number) {
    const c = this.ctx, w = 0.7 * ts, h = 1.7 * ts, l = ox + z.x * ts - w / 2, y = oy + z.y * ts;
    c.fillStyle = "#2a5d34"; c.fillRect(l + 2, y + h * 0.62, w * 0.42, h * 0.38); c.fillRect(l + w * 0.5, y + h * 0.62, w * 0.42, h * 0.38);
    c.fillStyle = "#3c8f52"; c.fillRect(l, y + h * 0.3, w, h * 0.34);
    c.fillRect(l + (z.face > 0 ? w : -w * 0.4), y + h * 0.32, w * 0.4, h * 0.1); // arm
    c.fillStyle = "#6fcf7e"; c.fillRect(l + 1, y, w - 2, h * 0.32);
    c.fillStyle = "#c0151f"; c.fillRect(l + w / 2 + z.face * w * 0.12 - 3, y + h * 0.12, 4, 4); c.fillRect(l + w / 2 + z.face * w * 0.12 + 4, y + h * 0.12, 3, 4);
    if (z.hp < 6) { c.fillStyle = "#222"; c.fillRect(l, y - 8, w, 4); c.fillStyle = "#ff4d4d"; c.fillRect(l, y - 8, (w * z.hp) / 6, 4); }
  }
  private drawCrystal(x: number, y: number, ts: number, t: number) {
    const c = this.ctx, r = ts * 0.5;
    c.save(); c.translate(x, y);
    c.shadowColor = "#38bdf8"; c.shadowBlur = 14 + Math.sin(t * 4) * 4;
    c.fillStyle = "#4cc4ff"; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.75, 0); c.lineTo(0, r); c.lineTo(-r * 0.75, 0); c.closePath(); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "#b9ecff"; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.75, 0); c.lineTo(0, 0); c.closePath(); c.fill();
    c.fillStyle = "#ff7a00"; c.font = `bold ${Math.round(ts * 0.55)}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 0, 2);
    c.restore();
  }
}
