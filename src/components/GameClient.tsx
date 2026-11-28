"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BLOCKS, COLORS, Game, HudState, Mode, RECIPES } from "@/game/engine";
import { buildPool, shuffle, mulberry32, targetFor } from "@/lib/questions";
import { buildReport, downloadBlob } from "@/lib/report";
import type { Attempt, Point, PublicUser, Question, QuestionRecord, Unit } from "@/lib/types";

interface Props {
  user: PublicUser;
  subject: string;
  chapter: { id: string; title: string };
  unit: Unit;
  extraPoints: Point[];
  nextHref: string;
}
interface Modal { q: Question; source: "crystal" | "quick"; t0: number; picked: number | null }

const EMPTY_HUD: HudState = {
  mode: "survival", hp: 20, maxHp: 20, night: false, clock: 0, inv: {}, tools: { pick: 0, sword: 0 }, hotbar: [], selected: 0,
  flying: false, msg: "", zombies: 0, crystals: 0, nearCrystal: false, crystalHint: null, touchMode: "mine",
};

export default function GameClient({ user, subject, chapter, unit, extraPoints, nextHref }: Props) {
  const [phase, setPhase] = useState<"intro" | "playing" | "won">("intro");
  const [mode, setMode] = useState<Mode>("survival");
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [modal, setModal] = useState<Modal | null>(null);
  const [correct, setCorrect] = useState(0);
  const [target, setTarget] = useState(15);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(true);
  const [craft, setCraft] = useState(() => typeof window === "undefined" || window.innerWidth > 1100);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "error">("saving");
  const [report, setReport] = useState<{ blob: Blob; filename: string } | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const queue = useRef<Question[]>([]);
  const records = useRef<QuestionRecord[]>([]);
  const correctRef = useRef(0);
  const startedAt = useRef(0);
  const modalRef = useRef<Modal | null>(null);
  const targetRef = useRef(15);
  const modeRef = useRef<Mode>("survival");
  const helpRef = useRef(true);
  helpRef.current = help;
  modalRef.current = modal;

  const win = useCallback(async () => {
    const g = gameRef.current;
    g?.finish();
    const durationSec = Math.round((Date.now() - startedAt.current) / 1000);
    const total = records.current.length;
    const draft: Attempt = {
      id: "", subject, chapterId: chapter.id, chapterTitle: chapter.title, unitId: unit.id, unitTitle: unit.title, mode: modeRef.current,
      startedAt: startedAt.current, durationSec, target: targetRef.current, correct: correctRef.current, total,
      accuracy: total ? correctRef.current / total : 0, records: records.current,
    };
    setAttempt(draft);
    setPhase("won");
    setSaveState("saving");
    try {
      const res = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      if (!res.ok) throw new Error("save failed");
      setSaveState("saved");
    } catch { setSaveState("error"); }
    try {
      const rep = await buildReport(draft, user);
      setReport(rep);
      downloadBlob(rep.blob, rep.filename); // automatic download
    } catch (e) { console.error("PDF failed", e); }
  }, [chapter, subject, unit, user]);

  const ask = useCallback((source: "crystal" | "quick") => {
    if (modalRef.current) return;
    let q = queue.current.shift();
    if (!q) return;
    const g = gameRef.current;
    if (g) { g.paused = true; g.clearInput(); }
    setModal({ q, source, t0: performance.now(), picked: null });
  }, []);

  const answer = useCallback((idx: number) => {
    const m = modalRef.current;
    if (!m || m.picked !== null) return;
    const timeMs = Math.round(performance.now() - m.t0);
    const ok = idx === m.q.answer;
    records.current.push({ prompt: m.q.prompt, options: m.q.options, answer: m.q.answer, chosen: idx, correct: ok, timeMs });
    setModal({ ...m, picked: idx });
    if (ok) { correctRef.current += 1; setCorrect(correctRef.current); }
    else queue.current.splice(Math.min(queue.current.length, 3 + Math.floor(Math.random() * 3)), 0, m.q);
    setTimeout(() => {
      const g = gameRef.current;
      setModal(null);
      g?.answered(ok);
      if (m.source === "crystal") g?.consumeCrystal();
      if (correctRef.current >= targetRef.current) win();
      else if (g) g.paused = false;
    }, 1500);
  }, [win]);

  const begin = (m: Mode) => {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const pool = buildPool(subject, unit, extraPoints, seed);
    queue.current = shuffle(pool, mulberry32(seed + 1));
    const t = targetFor(pool.length);
    targetRef.current = t; setTarget(t);
    records.current = []; correctRef.current = 0; setCorrect(0);
    modeRef.current = m; setMode(m);
    startedAt.current = Date.now();
    setReport(null); setAttempt(null);
    setHelp(true);
    setPhase("playing");
  };

  // create / destroy game
  useEffect(() => {
    if (phase !== "playing" || !canvasRef.current) return;
    const seed = (Date.now() & 0xffffff) + 7;
    const g = new Game(canvasRef.current, mode, seed, setHud, () => ask("crystal"));
    gameRef.current = g;
    g.start();
    g.paused = true; // wait for the how-to-play screen to be closed
    return () => { g.destroy(); gameRef.current = null; };
  }, [phase, mode, ask]);

  // keyboard
  useEffect(() => {
    if (phase !== "playing") return;
    const down = (e: KeyboardEvent) => {
      const m = modalRef.current;
      if (m) return; // questions are answered by clicking only
      if (helpRef.current) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === "Escape") { setMenu((v) => { const nv = !v; const g = gameRef.current; if (g) { g.paused = nv; g.clearInput(); } return nv; }); return; }
      if (e.code === "KeyC") { setCraft((v) => !v); return; }
      gameRef.current?.keyDown(e.code);
    };
    const up = (e: KeyboardEvent) => gameRef.current?.keyUp(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [phase, answer, ask]);

  const pointer = (type: "down" | "up" | "move") => (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    gameRef.current?.pointer(type === "move" ? "move" : type, e.clientX - r.left, e.clientY - r.top, e.button);
  };

  const pct = Math.min(100, (correct / target) * 100);
  const hearts = Array.from({ length: 10 }, (_, i) => (hud.hp >= (i + 1) * 2 ? "full" : hud.hp === i * 2 + 1 ? "half" : "empty"));

  // ---------- intro ----------
  if (phase === "intro")
    return (
      <>
        <div className="card">
          <h2>Choose your game mode</h2>
          <p className="muted">
            Win by answering <b>{targetFor(unit.points.length * 2 + unit.mcq.length + unit.gens.length * 3)} questions correctly</b>. Glowing blue crystals appear in the world, so walk (or fly) into one to get a question.
          </p>
          <div className="mode-grid">
            <button className="mode-card survival" onClick={() => begin("survival")}>
              <h3>⚔️ Survival mode</h3>
              <ul><li>Chop trees, mine stone and craft tools</li><li>Build a shelter before night falls</li><li>Fight zombies, and wrong answers attract more!</li></ul>
              <span className="btn btn-primary btn-sm">Play survival</span>
            </button>
            <button className="mode-card creative" onClick={() => begin("creative")}>
              <h3>🕊️ Creative mode</h3>
              <ul><li>Fly anywhere and take no damage</li><li>Unlimited blocks to build castles and maps</li><li>Answer crystals whenever you like</li></ul>
              <span className="btn btn-secondary btn-sm">Play creative</span>
            </button>
          </div>
          <div className="keys">
            <span><kbd>A</kbd><kbd>D</kbd> move</span><span><kbd>Space</kbd>/<kbd>W</kbd> jump or fly up</span><span><kbd>S</kbd> fly down</span>
            <span><b>Left click</b> mine / attack</span><span><b>Right click</b> place block</span><span><kbd>1</kbd>–<kbd>0</kbd> hotbar</span>
            <span><kbd>C</kbd> crafting</span><span><kbd>F</kbd> toggle flying (creative)</span>
          </div>
        </div>
        <KeyFacts unit={unit} />
      </>
    );

  // ---------- game ----------
  return (
    <>
      <div className="game-shell">
        <canvas
          ref={canvasRef}
          onPointerDown={pointer("down")}
          onPointerUp={pointer("up")}
          onPointerLeave={pointer("up")}
          onPointerMove={pointer("move")}
          onContextMenu={(e) => e.preventDefault()}
          onWheel={(e) => gameRef.current?.scroll(e.deltaY)}
        />
        <div className="hud">
          <div className="hud-top">
            <div className="hud-box">
              {mode === "survival" ? (
                <span className="hearts">{hearts.map((h, i) => <span key={i} className={h === "empty" ? "empty" : ""}>{h === "half" ? "♡" : "♥"}</span>)}</span>
              ) : <span>🕊️ Creative {hud.flying ? "· flying" : "· walking"}</span>}
              <div style={{ fontWeight: 600, fontSize: "0.78rem", opacity: 0.85 }}>
                {hud.night ? "🌙 Night" : "☀️ Day"}{mode === "survival" && ` · 🧟 ${hud.zombies}`}
              </div>
            </div>
            <div className="hud-box goal">
              ⭐ Correct answers: {correct} / {target}
              <div className="bar"><i style={{ width: `${pct}%` }} /></div>
            </div>
            <div style={{ display: "flex", gap: 6, pointerEvents: "auto" }}>
              <button className="btn btn-secondary btn-sm" onClick={() => ask("quick")}>❓ Ask me a question</button>
              <button className="btn btn-ghost btn-sm" title="How to play" onClick={() => { setHelp(true); if (gameRef.current) { gameRef.current.paused = true; gameRef.current.clearInput(); } }}>❔ Help</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setMenu(true)}>⏸</button>
            </div>
          </div>
          {hud.msg && <div className="toast">{hud.msg}</div>}
          {hud.crystalHint && hud.crystalHint.dist > 3 && (
            <div className={`pointer ${hud.crystalHint.dir > 0 ? "right" : "left"}`}>
              {hud.crystalHint.dir > 0 ? "Crystal " : "◀ Crystal "}{hud.crystalHint.dist} blocks{hud.crystalHint.dir > 0 ? " ▶" : ""}
            </div>
          )}
          {mode === "survival" && craft && (
            <div className="craft">
              <h4>🔨 Crafting (C)</h4>
              {RECIPES.map((r) => {
                const can = Object.entries(r.cost).every(([k, v]) => (hud.inv[Number(k)] ?? 0) >= (v as number));
                return (
                  <div className="recipe" key={r.id}>
                    <div>{r.name}<small>{r.desc}</small></div>
                    <button disabled={!can} onClick={() => gameRef.current?.craft(r.id)}>Craft</button>
                  </div>
                );
              })}
              <div className="recipe"><small>Pickaxe: {["hand", "wood", "stone"][hud.tools.pick]} · Sword: {["fists", "wood", "stone"][hud.tools.sword]}</small></div>
            </div>
          )}
          <div className="touch">
            <div>
              <button onPointerDown={() => gameRef.current?.setKey("KeyA", true)} onPointerUp={() => gameRef.current?.setKey("KeyA", false)}>◀</button>
              <button onPointerDown={() => gameRef.current?.setKey("KeyD", true)} onPointerUp={() => gameRef.current?.setKey("KeyD", false)}>▶</button>
            </div>
            <div>
              <button onClick={() => gameRef.current?.setTouchMode(hud.touchMode === "mine" ? "place" : "mine")}>{hud.touchMode === "mine" ? "⛏" : "🧱"}</button>
              <button onPointerDown={() => gameRef.current?.setKey("Space", true)} onPointerUp={() => gameRef.current?.setKey("Space", false)}>▲</button>
            </div>
          </div>
          <div className="hotbar">
            {hud.hotbar.map((b, i) => (
              <div key={i} className={`slot ${hud.selected === i ? "sel" : ""} ${mode === "survival" && !(hud.inv[b] > 0) ? "empty" : ""}`} onClick={() => gameRef.current?.select(i)} title={BLOCKS[b]?.name}>
                <span>{(i + 1) % 10}</span>
                <i style={{ background: COLORS[b] }} />
                {mode === "survival" && <b>{hud.inv[b] ?? 0}</b>}
              </div>
            ))}
          </div>
        </div>

        {help && !modal && phase === "playing" && (
          <div className="overlay">
            <div className="modal howto">
              <h2 style={{ fontSize: "1.4rem" }}>How to play</h2>
              <p className="goal-line">🎯 <b>Your goal:</b> collect <b>{target} correct answers</b>. Walk into a glowing blue <span className="gem">?</span> crystal to get a question, then click the right answer.</p>
              <ol className="how">
                <li><span>↔️</span><div><b>Move</b>: press <kbd>A</kbd> / <kbd>D</kbd> or the arrow keys</div></li>
                <li><span>⤴️</span><div><b>{mode === "creative" ? "Fly up" : "Jump"}</b>: <kbd>Space</kbd> or <kbd>W</kbd>{mode === "creative" ? <>, <b>fly down</b>: <kbd>S</kbd></> : null}</div></li>
                <li><span>⛏️</span><div><b>Mine or attack</b>: hold the <b>left mouse button</b> on a block{mode === "survival" ? " or a zombie" : ""}</div></li>
                <li><span>🧱</span><div><b>Place a block</b>: <b>right-click</b> where you want it (choose the block in the bar at the bottom)</div></li>
                {mode === "survival" ? (
                  <>
                    <li><span>🪵</span><div><b>First</b>: mine a tree trunk, then use the <b>Crafting</b> panel on the right to make planks, a pickaxe and a sword</div></li>
                    <li><span>🏠</span><div><b>Before night</b>: craft an <b>Instant shelter</b> (16 planks) to hide from zombies 🧟</div></li>
                  </>
                ) : (
                  <li><span>🕊️</span><div>You can <b>fly</b> and nothing can hurt you. Build whatever you like between questions!</div></li>
                )}
              </ol>
              <p className="muted" style={{ margin: "6px 0 14px" }}>Tip: an arrow at the top of the game shows where the nearest crystal is. All questions are answered by <b>clicking</b>.</p>
              <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => { setHelp(false); if (gameRef.current) gameRef.current.paused = false; }}>Got it, let&apos;s play!</button>
            </div>
          </div>
        )}

        {modal && (
          <div className="overlay">
            <div className="modal">
              <h2><span className="pill orange">Knowledge crystal</span> <span className="pill">Question {records.current.length + (modal.picked === null ? 1 : 0)}</span></h2>
              <div className="q-prompt">{modal.q.prompt}</div>
              <div className="opts">
                {modal.q.options.map((o, i) => {
                  const cls = modal.picked === null ? "" : i === modal.q.answer ? "right" : i === modal.picked ? "wrong" : "";
                  return (
                    <button key={i} className={`opt ${cls}`} disabled={modal.picked !== null} onClick={() => answer(i)}>
                      {o}
                    </button>
                  );
                })}
              </div>
              {modal.picked !== null && (
                <p style={{ fontWeight: 800, color: modal.picked === modal.q.answer ? "var(--good)" : "var(--bad)" }}>
                  {modal.picked === modal.q.answer ? "Correct! 🎉" : `Not quite. The answer is: ${modal.q.options[modal.q.answer]}`}
                </p>
              )}
            </div>
          </div>
        )}

        {menu && !modal && (
          <div className="overlay">
            <div className="modal" style={{ textAlign: "center" }}>
              <h2>Paused</h2>
              <p className="muted">Your progress in this game: {correct} / {target} correct answers.</p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <button className="btn btn-primary" onClick={() => { setMenu(false); if (gameRef.current) gameRef.current.paused = false; }}>Resume</button>
                <button className="btn btn-ghost" onClick={() => setPhase("intro")}>Quit to menu</button>
              </div>
            </div>
          </div>
        )}

        {phase === "won" && attempt && (
          <div className="overlay">
            <div className="modal" style={{ textAlign: "center" }}>
              <div style={{ fontSize: "3rem" }}>🏆</div>
              <h2 style={{ fontSize: "1.6rem" }}>Unit complete!</h2>
              <p className="muted">{unit.title}</p>
              <div className="result-stats">
                <div><b>{Math.round(attempt.accuracy * 100)}%</b>accuracy</div>
                <div><b>{attempt.correct}/{attempt.total}</b>correct</div>
                <div><b>{Math.floor(attempt.durationSec / 60)}:{String(attempt.durationSec % 60).padStart(2, "0")}</b>time played</div>
              </div>
              <p className="muted" style={{ fontSize: "0.88rem" }}>
                {saveState === "saving" && "Saving your record…"}
                {saveState === "saved" && "✓ Saved to your learning record."}
                {saveState === "error" && "⚠ Could not save your record, but your PDF report is still available."}
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 8 }}>
                <button className="btn btn-primary" disabled={!report} onClick={() => report && downloadBlob(report.blob, report.filename)}>
                  {report ? "⬇ Download PDF report" : "Preparing PDF…"}
                </button>
                <Link className="btn btn-secondary" href={nextHref}>Next unit →</Link>
                <button className="btn btn-ghost" onClick={() => setPhase("intro")}>Play again</button>
              </div>
            </div>
          </div>
        )}
      </div>
      <KeyFacts unit={unit} />
    </>
  );
}

function KeyFacts({ unit }: { unit: Unit }) {
  return (
    <details className="card" style={{ marginTop: 18 }}>
      <summary style={{ cursor: "pointer", fontWeight: 900 }}>📖 Key facts in this unit ({unit.points.length}) – review before you play</summary>
      <div className="scroll-x" style={{ marginTop: 10 }}>
        <table>
          <tbody>
            {unit.points.map((p, i) => (
              <tr key={i}><td style={{ fontWeight: 800, width: "32%" }}>{p.t}</td><td>{p.d}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
