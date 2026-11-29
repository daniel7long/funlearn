"use client";
import { useEffect, useMemo, useRef, useState } from "react";

export interface SceneProps {
  target: number;
  /** Opens a question. Returns false if one is already open. `cb` is called after the learner answers. */
  ask: (cb: (ok: boolean) => void) => boolean;
  onWin: () => void;
  onRestart: () => void;
}

interface Obj { e: string; n: string; x: number; y: number }
interface Area { name: string; icon: string; key: string; bg: string; objects: Obj[] }

const AREAS: Area[] = [
  { name: "Library", icon: "📚", key: "Rusty key", bg: "linear-gradient(#1b1030, #2a1a45 60%, #3a2410 60%, #24160a)", objects: [
    { e: "📚", n: "Dusty bookshelf", x: 10, y: 36 }, { e: "🖼️", n: "Creepy painting", x: 42, y: 34 }, { e: "🕰️", n: "Grandfather clock", x: 82, y: 38 },
    { e: "📜", n: "Old scroll", x: 28, y: 68 }, { e: "🕯️", n: "Candlestick", x: 62, y: 70 } ] },
  { name: "Cellar", icon: "🛢️", key: "Silver key", bg: "linear-gradient(#0b1a1f, #13292e 58%, #20201c 58%, #121210)", objects: [
    { e: "🛢️", n: "Old barrel", x: 12, y: 58 }, { e: "🕸️", n: "Giant cobweb", x: 44, y: 34 }, { e: "🍷", n: "Wine rack", x: 80, y: 40 },
    { e: "⚰️", n: "Coffin", x: 30, y: 72 }, { e: "🐀", n: "Rat hole", x: 64, y: 70 } ] },
  { name: "Attic", icon: "🧸", key: "Bone key", bg: "linear-gradient(#22112a, #3a1c3f 62%, #2b1a14 62%, #170e0b)", objects: [
    { e: "🧸", n: "Broken teddy", x: 12, y: 62 }, { e: "🎭", n: "Creepy mask", x: 46, y: 36 }, { e: "📦", n: "Locked trunk", x: 80, y: 62 },
    { e: "🦇", n: "Sleeping bat", x: 24, y: 32 }, { e: "🎠", n: "Music box", x: 62, y: 70 } ] },
  { name: "Hall", icon: "💀", key: "Golden key", bg: "linear-gradient(#150c1f, #251338 60%, #1c1c24 60%, #0e0e14)", objects: [
    { e: "💀", n: "Skeleton", x: 10, y: 50 }, { e: "🗿", n: "Stone statue", x: 34, y: 44 }, { e: "🔮", n: "Crystal ball", x: 66, y: 62 },
    { e: "🛏️", n: "Old bed", x: 82, y: 50 }, { e: "🖼️", n: "Portrait", x: 52, y: 32 } ] },
];

const CLUES = [
  "A torn page: “The ghost fears the light of knowledge.”", "Scratched on the wall: “Trust the numbers, not the shadows.”", "A faded note: “Four keys open the way out.”",
  "A tiny voice whispers: “Keep going, you are close.”", "A diary entry: “I hid the first key where books sleep.”", "A cold breath carries a word: “Cellar…”",
  "A footprint points toward the stairs.", "Dripping water spells: “D-O-W-N”.", "A music box plays a few notes: “mi-fa-sol”.",
  "A child's drawing shows a door with four locks.", "A hidden note: “The mirror never lies.”", "A moth lands on a map of the house.",
  "A ghostly hand writes: “Almost there!”", "A cracked locket opens: “Courage lights the way.”", "A letter: “The golden key waits in the Hall.”",
  "The last clue glows: “Open the door and RUN!”", "Behind the frame: “You are braver than you think.”", "A whisper: “Free at last…”",
];

const LIVES = 5;

export default function EscapeRoom({ target, ask, onWin, onRestart }: SceneProps) {
  const counts = useMemo(() => AREAS.map((_, i) => Math.floor(target / 4) + (i < target % 4 ? 1 : 0)), [target]);
  const [solved, setSolved] = useState<Record<string, string>>({});
  const [lives, setLives] = useState(LIVES);
  const [areaIdx, setAreaIdx] = useState(0);
  const [scare, setScare] = useState(0);
  const [toast, setToast] = useState("");
  const [light, setLight] = useState({ x: 50, y: 50 });
  const [notes, setNotes] = useState(false);
  const [brief, setBrief] = useState(true);
  const total = Object.keys(solved).length;
  const solvedIn = (a: number) => Object.keys(solved).filter((k) => k.startsWith(`${a}-`)).length;
  const areaDone = (a: number) => solvedIn(a) >= counts[a];
  const unlocked = (a: number) => AREAS.slice(0, a).every((_, i) => areaDone(i));
  const keys = AREAS.filter((_, i) => areaDone(i)).length;
  const allDone = keys === AREAS.length;
  const over = lives <= 0;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = (m: string, ms = 3500) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), ms);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (a: number, i: number) => {
    const id = `${a}-${i}`;
    if (over || brief) return;
    if (solved[id]) return say(`🔎 You already searched this. ${solved[id]}`);
    ask((ok) => {
      if (ok) {
        const clue = CLUES[total % CLUES.length];
        setSolved((s) => ({ ...s, [id]: clue }));
        const doneNow = Object.keys(solved).filter((k) => k.startsWith(`${a}-`)).length + 1 >= counts[a];
        if (doneNow) {
          say(`🗝️ You found the ${AREAS[a].key}! ${a < 3 ? "A new room is open…" : "The exit door is unlocked!"}`, 4500);
          if (a < 3) setTimeout(() => setAreaIdx(a + 1), 1800);
        } else say(`🔎 Clue: ${clue}`);
      } else {
        setLives((l) => l - 1);
        setScare((n) => n + 1);
        say("😱 Wrong! A candle blew out…", 2500);
      }
    });
  };

  const area = AREAS[areaIdx];
  return (
    <div
      className="escape"
      style={{ background: area.bg, ["--mx" as string]: `${light.x}%`, ["--my" as string]: `${light.y}%` }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setLight({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
      }}
    >
      <div className="moon">🌕</div>
      <div className="floor-line" />
      {area.objects.slice(0, counts[areaIdx]).map((o, i) => {
        const done = !!solved[`${areaIdx}-${i}`];
        return (
          <button key={i} className={`hotspot ${done ? "done" : ""}`} style={{ left: `${o.x}%`, top: `${o.y}%` }} onClick={() => search(areaIdx, i)} title={o.n}>
            <span className="emoji">{o.e}</span>
            <span className="label">{done ? "✓ searched" : `Search: ${o.n}`}</span>
          </button>
        );
      })}
      {areaIdx === 3 && (
        <button className={`exit-door ${allDone ? "open" : ""}`} onClick={() => (allDone ? onWin() : say("🔒 The door has 4 locks. Find all 4 keys first! (" + keys + "/4)"))}>
          <span>{allDone ? "🚪" : "🔒"}</span>
          <b>{allDone ? "OPEN THE EXIT DOOR!" : `Exit door (${keys}/4 keys)`}</b>
        </button>
      )}
      <div className="dark" />

      <div className="esc-top">
        <div className="hud-box">{Array.from({ length: LIVES }, (_, i) => <span key={i} style={{ opacity: i < lives ? 1 : 0.2 }}>🕯️</span>)}</div>
        <div className="hud-box">🗝️ Keys {keys}/4 · ✅ Solved {total}/{target}</div>
      </div>
      <div className="rooms">
        {AREAS.map((a, i) => (
          <button key={a.name} disabled={!unlocked(i)} className={`${i === areaIdx ? "on" : ""} ${areaDone(i) ? "ok" : ""}`} onClick={() => setAreaIdx(i)}>
            {unlocked(i) ? a.icon : "🔒"} {a.name} {areaDone(i) ? "✓" : `${solvedIn(i)}/${counts[i]}`}
          </button>
        ))}
      </div>
      {toast && <div className="toast esc-toast">{toast}</div>}
      <div className="notes">
        <button className="btn btn-sm btn-secondary" onClick={() => setNotes((v) => !v)}>📓 Clue notebook ({total})</button>
        {notes && (
          <ul>
            {Object.values(solved).length === 0 && <li className="muted">No clues yet. Click an object to search it!</li>}
            {Object.values(solved).map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        )}
      </div>
      {scare > 0 && <div key={scare} className="scare"><span>👻</span></div>}
      {brief && (
        <div className="overlay">
          <div className="modal howto">
            <div style={{ fontSize: "2.6rem", textAlign: "center" }}>👻</div>
            <h2 style={{ fontSize: "1.3rem", textAlign: "center" }}>Escape the haunted house!</h2>
            <p className="goal-line">The door slammed shut behind you! Search the <b>4 spooky rooms</b>. Every object hides a riddle: answer <b>{target} riddles</b> to find the clues and <b>4 keys</b>, then unlock the exit door in the Hall.</p>
            <ol className="how">
              <li><span>🔎</span><div><b>Click an object</b> in the room (move your mouse: your lantern lights up the dark).</div></li>
              <li><span>🗝️</span><div><b>Right answer</b> = a clue. Finish a room to win its key and open the next room.</div></li>
              <li><span>🕯️</span><div><b>Wrong answer</b> = a candle blows out and a ghost appears! You have {LIVES} candles.</div></li>
            </ol>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setBrief(false)}>Enter the house 🚪</button>
          </div>
        </div>
      )}
      {over && (
        <div className="overlay">
          <div className="modal" style={{ textAlign: "center" }}>
            <div style={{ fontSize: "3rem" }}>👻</div>
            <h2>All the candles went out!</h2>
            <p className="muted">The ghost caught you. Don&apos;t worry, you can try again with fresh riddles.</p>
            <button className="btn btn-primary" onClick={onRestart}>Try again</button>
          </div>
        </div>
      )}
    </div>
  );
}
