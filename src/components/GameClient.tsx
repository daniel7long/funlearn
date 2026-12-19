"use client";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import EscapeRoom from "./EscapeRoom";
import TreasureHunt from "./TreasureHunt";
import { buildPool, targetFor, LEVEL_LABEL } from "@/lib/questions";
import { buildReport, downloadBlob } from "@/lib/report";
import type { Attempt, GameMode, Point, PublicUser, Question, QuestionRecord, Unit } from "@/lib/types";

interface Props {
  user: PublicUser;
  subject: string;
  chapter: { id: string; title: string };
  unit: Unit;
  extraPoints: Point[];
  nextHref: string;
}
interface Modal { q: Question; t0: number; picked: number | null }

export default function GameClient({ user, subject, chapter, unit, extraPoints, nextHref }: Props) {
  const [phase, setPhase] = useState<"intro" | "playing" | "won">("intro");
  const [mode, setMode] = useState<GameMode>("escape");
  const [run, setRun] = useState(0); // bumps on every (re)start so scenes reset
  const [modal, setModal] = useState<Modal | null>(null);
  const [correct, setCorrect] = useState(0);
  const [target, setTarget] = useState(16);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "error">("saving");
  const [report, setReport] = useState<{ blob: Blob; filename: string } | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);

  const queue = useRef<Question[]>([]);
  const records = useRef<QuestionRecord[]>([]);
  const correctRef = useRef(0);
  const startedAt = useRef(0);
  const modalRef = useRef<Modal | null>(null);
  const targetRef = useRef(16);
  const modeRef = useRef<GameMode>("escape");
  const cbRef = useRef<((ok: boolean) => void) | null>(null);
  modalRef.current = modal;

  const win = useCallback(async () => {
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

  /** Scenes call this to show the next question. */
  const ask = useCallback((cb: (ok: boolean) => void) => {
    if (modalRef.current) return false;
    const q = queue.current.shift();
    if (!q) return false;
    cbRef.current = cb;
    setModal({ q, t0: performance.now(), picked: null });
    return true;
  }, []);

  const answer = (idx: number) => {
    const m = modalRef.current;
    if (!m || m.picked !== null) return;
    const timeMs = Math.round(performance.now() - m.t0);
    const ok = idx === m.q.answer;
    records.current.push({ prompt: m.q.passageTitle ? `[Reading: ${m.q.passageTitle}] ${m.q.prompt}` : m.q.prompt, options: m.q.options, answer: m.q.answer, chosen: idx, correct: ok, timeMs });
    setModal({ ...m, picked: idx });
    if (ok) { correctRef.current += 1; setCorrect(correctRef.current); }
    else queue.current.splice(Math.min(queue.current.length, 3 + Math.floor(Math.random() * 3)), 0, m.q);
    setTimeout(() => {
      setModal(null);
      cbRef.current?.(ok);
    }, 1500);
  };

  const begin = (m: GameMode) => {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const pool = buildPool(subject, unit, extraPoints, seed);
    queue.current = pool; // already shuffled, with readings spread through the early questions
    const t = targetFor(pool.length);
    targetRef.current = t; setTarget(t);
    records.current = []; correctRef.current = 0; setCorrect(0);
    modeRef.current = m; setMode(m);
    startedAt.current = Date.now();
    setReport(null); setAttempt(null); setModal(null);
    setRun((r) => r + 1);
    setPhase("playing");
  };

  if (phase === "intro")
    return (
      <>
        <div className="card">
          <h2>Choose your game</h2>
          <p className="muted">Solve about <b>{targetFor(unit.points.length * 2 + unit.mcq.length + unit.gens.length * 3)} puzzles</b> to win. Every puzzle is a question from this unit, so click the right answer to move forward.{subject === "math" && " Questions start easy and get harder, with real-life problems along the way."}</p>
          <div className="mode-grid">
            <button className="mode-card survival" onClick={() => begin("escape")}>
              <h3>👻 Escape Room</h3>
              <ul><li>You are locked in a scary haunted house</li><li>Solve riddles to find clues and 4 keys</li><li>Wrong answers blow out your candles!</li></ul>
              <span className="btn btn-primary btn-sm">Enter the house</span>
            </button>
            <button className="mode-card creative" onClick={() => begin("treasure")}>
              <h3>🏴‍☠️ Treasure Hunt</h3>
              <ul><li>Get a mission, such as buying a special gift</li><li>Sail to islands and solve puzzles to earn coins</li><li>Collect enough coins to complete your mission</li></ul>
              <span className="btn btn-secondary btn-sm">Set sail</span>
            </button>
          </div>
        </div>
        <KeyFacts unit={unit} />
      </>
    );

  const pct = Math.min(100, (correct / target) * 100);
  const scene = { target, ask, onWin: win, onRestart: () => begin(modeRef.current) };
  return (
    <>
      <div className="game-shell">
        {mode === "escape" ? <EscapeRoom key={run} {...scene} /> : <TreasureHunt key={run} {...scene} />}
        <div className="progress-strip" title="Correct answers">
          <span>⭐ {mode === "escape" ? `${correct} / ${target} correct` : `${correct} correct answers`}</span>
          <div className="bar">{mode === "escape" && <i style={{ width: `${pct}%` }} />}</div>
          <button className="btn btn-ghost btn-sm" onClick={() => { if (confirm("Leave this game? Your progress in it will be lost.")) setPhase("intro"); }}>Quit</button>
        </div>

        {modal && (
          <div className="overlay" style={{ zIndex: 30 }}>
            <div className="modal">
              <h2>
                <span className="pill orange">{mode === "escape" ? "👻 Riddle" : "💰 Treasure puzzle"}</span>{" "}
                <span className="pill">Question {records.current.length + (modal.picked === null ? 1 : 0)}</span>{" "}
                {modal.q.kind && <span className="pill good">{modal.q.kind}</span>}{" "}
                {modal.q.level && <span className={`pill lv${modal.q.level}`}>{LEVEL_LABEL[modal.q.level]}</span>}
              </h2>
              {modal.q.passage && (
                <div className="passage">
                  <b>{modal.q.passageTitle}</b>
                  <p>{modal.q.passage}</p>
                </div>
              )}
              <div className="q-prompt">{modal.q.prompt}</div>
              <div className="opts">
                {modal.q.options.map((o, i) => {
                  const cls = modal.picked === null ? "" : i === modal.q.answer ? "right" : i === modal.picked ? "wrong" : "";
                  return <button key={i} className={`opt ${cls}`} disabled={modal.picked !== null} onClick={() => answer(i)}>{o}</button>;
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

        {phase === "won" && attempt && (
          <div className="overlay" style={{ zIndex: 40 }}>
            <div className="modal" style={{ textAlign: "center" }}>
              <div style={{ fontSize: "3rem" }}>{mode === "escape" ? "🚪" : "🏆"}</div>
              <h2 style={{ fontSize: "1.6rem" }}>{mode === "escape" ? "You escaped!" : "Mission complete!"}</h2>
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
