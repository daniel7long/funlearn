"use client";
import Fx from "./Fx";
import Festive from "./Festive";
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
    { e: "📜", n: "Old scroll", x: 28, y: 68 }, { e: "🕯️", n: "Candlestick", x: 62, y: 70 }, { e: "🌍", n: "Old globe", x: 0, y: 0 }, { e: "🗝️", n: "Key cabinet", x: 0, y: 0 }, { e: "🪞", n: "Cracked mirror", x: 0, y: 0 }, { e: "✒️", n: "Ink desk", x: 0, y: 0 }, { e: "🦉", n: "Stuffed owl", x: 0, y: 0 } ] },
  { name: "Cellar", icon: "🛢️", key: "Silver key", bg: "linear-gradient(#0b1a1f, #13292e 58%, #20201c 58%, #121210)", objects: [
    { e: "🛢️", n: "Old barrel", x: 12, y: 58 }, { e: "🕸️", n: "Giant cobweb", x: 44, y: 34 }, { e: "🍷", n: "Wine rack", x: 80, y: 40 },
    { e: "⚰️", n: "Coffin", x: 30, y: 72 }, { e: "🐀", n: "Rat hole", x: 64, y: 70 }, { e: "🪣", n: "Rusty bucket", x: 0, y: 0 }, { e: "⛓️", n: "Iron chains", x: 0, y: 0 }, { e: "🧪", n: "Potion shelf", x: 0, y: 0 }, { e: "🪜", n: "Broken ladder", x: 0, y: 0 }, { e: "🍄", n: "Mouldy corner", x: 0, y: 0 } ] },
  { name: "Attic", icon: "🧸", key: "Bone key", bg: "linear-gradient(#22112a, #3a1c3f 62%, #2b1a14 62%, #170e0b)", objects: [
    { e: "🧸", n: "Broken teddy", x: 12, y: 62 }, { e: "🎭", n: "Creepy mask", x: 46, y: 36 }, { e: "📦", n: "Locked trunk", x: 80, y: 62 },
    { e: "🦇", n: "Sleeping bat", x: 24, y: 32 }, { e: "🎠", n: "Music box", x: 62, y: 70 }, { e: "🪆", n: "Wooden doll", x: 0, y: 0 }, { e: "🧳", n: "Old suitcase", x: 0, y: 0 }, { e: "🕷️", n: "Spider nest", x: 0, y: 0 }, { e: "🎩", n: "Magician hat", x: 0, y: 0 }, { e: "🔭", n: "Telescope", x: 0, y: 0 } ] },
  { name: "Hall", icon: "💀", key: "Golden key", bg: "linear-gradient(#150c1f, #251338 60%, #1c1c24 60%, #0e0e14)", objects: [
    { e: "💀", n: "Skeleton", x: 10, y: 50 }, { e: "🗿", n: "Stone statue", x: 34, y: 44 }, { e: "🔮", n: "Crystal ball", x: 66, y: 62 },
    { e: "🛏️", n: "Old bed", x: 82, y: 50 }, { e: "🖼️", n: "Portrait", x: 52, y: 32 }, { e: "🛡️", n: "Old shield", x: 0, y: 0 }, { e: "⚔️", n: "Crossed swords", x: 0, y: 0 }, { e: "🏺", n: "Tall vase", x: 0, y: 0 }, { e: "🔔", n: "Servant bell", x: 0, y: 0 }, { e: "🪑", n: "Rocking chair", x: 0, y: 0 } ] },
];

/** 4 different clues for every object. Each game picks one at random, so notebooks differ from game to game. */
const CLUES: Record<string, string[]> = {
  "Dusty bookshelf": [
    "A book falls open: “The ghost fears the light of knowledge.”",
    "Between two books you find a note: “The first key sleeps where stories live.”",
    "A bookmark marks a page that reads: “Read carefully, escape quickly.”",
    "A tiny spider spells a word in its web: “K-N-O-W”."
  ],
  "Creepy painting": [
    "The painted eyes follow you, and a note behind the frame says: “You are braver than you think.”",
    "A hidden label on the frame reads: “Four keys, four rooms, one door.”",
    "In the painting's shadow someone scratched: “Look down, not up.”",
    "The portrait's mouth seems to whisper: “Keep going, you are close.”"
  ],
  "Grandfather clock": [
    "The clock stopped at midnight. A card inside says: “Time is short, think fast.”",
    "A secret drawer in the clock holds a note: “The cellar is next.”",
    "The pendulum is engraved: “Every tick is a clue.”",
    "Chimes ring three times and a voice sighs: “Three more rooms remain…”"
  ],
  "Old scroll": [
    "The scroll unrolls: “Trust the numbers, not the shadows.”",
    "Faded ink: “Whoever answers true shall walk through.”",
    "A map corner shows stairs leading down.",
    "A riddle in the margin: “What gets sharper the more you use it? Your mind.”"
  ],
  "Candlestick": [
    "Hot wax spells out: “Never let the last candle die.”",
    "A tiny note is stuck in the wax: “The ghost hates bright light.”",
    "The flame bends toward the cellar door.",
    "Burnt letters on the candlestick: “H-E-L-P-F-U-L”."
  ],
  "Old barrel": [
    "Inside the barrel: a damp note, “The silver key hides in the dark.”",
    "Scratched on the lid: “Count the barrels, then count again.”",
    "You hear a hollow knock, three times, from the floor below.",
    "Dripping water spells: “D-O-W-N”."
  ],
  "Giant cobweb": [
    "A spider has woven: “Patience wins.”",
    "Caught in the web is a scrap: “The attic is above the stairs.”",
    "The web glows faintly and points to the east wall.",
    "A tiny voice squeaks: “Even small clues matter.”"
  ],
  "Wine rack": [
    "A dusty label reads: “Vintage: the year the ghost arrived.”",
    "Behind a bottle: “The bravest learner finds the key.”",
    "One bottle is empty and contains a rolled-up note: “Almost there!”",
    "A bottle clinks and whispers: “Do not be afraid of the dark.”"
  ],
  "Coffin": [
    "Inside the lid, someone carved: “Sleep is for the ghosts, not for you.”",
    "A cold breath carries a word: “Upstairs…”",
    "A note on the satin: “The silver key is not the last.”",
    "A bony hand points to a trapdoor in the ceiling."
  ],
  "Rat hole": [
    "A rat drops a scrap of paper: “Follow the cheese, find the key.”",
    "The tiny hole leads to a note: “The ghost cannot cross a bright circle.”",
    "Squeak squeak! The rat runs toward the stairs.",
    "A tiny voice squeaks: “Hurry, hurry, hurry!”"
  ],
  "Broken teddy": [
    "The teddy's stitched mouth hides a note: “I am not scary, the ghost is.”",
    "Inside the teddy: “The bone key waits near the music.”",
    "Its button eyes glow and it whispers: “Be brave.”",
    "A tag on the ear: “Please take me with you.”"
  ],
  "Creepy mask": [
    "Behind the mask: “Faces change, facts do not.”",
    "The mask's eyes light up: “The golden key waits in the Hall.”",
    "A note inside the mask: “Do not be fooled by tricks.”",
    "The mask giggles: “Every answer brings you closer.”"
  ],
  "Locked trunk": [
    "Inside the trunk: “Three keys found, one to go.”",
    "A diary page: “I hid the last key under the stairs.”",
    "A pressed flower falls out with a note: “Hope is stronger than fear.”",
    "The lid creaks: “The exit is in the Hall.”"
  ],
  "Sleeping bat": [
    "The bat opens one eye: “Do not wake the ghost…”",
    "It drops a note: “Listen carefully.”",
    "A tiny scroll hangs from its foot: “Four locks, four keys.”",
    "The bat squeaks twice and points downstairs."
  ],
  "Music box": [
    "The music box plays a few notes: “mi-fa-sol”.",
    "A paper in the box: “Dance, do not stop.”",
    "The tune repeats and the lid whispers: “Almost free.”",
    "A hidden compartment reveals: “The last riddle is the hardest.”"
  ],
  "Skeleton": [
    "Its bony hand holds a card: “You made it this far.”",
    "A note in its ribs: “Open the door and RUN!”",
    "The skull rattles: “Four keys open the way out.”",
    "A finger points to the big door at the end of the hall."
  ],
  "Stone statue": [
    "The statue's base reads: “Truth lives in the answer.”",
    "Carved on its arm: “Courage lights the way.”",
    "A crack in the stone reveals a tiny note: “The exit is near.”",
    "Its stone lips move: “Free at last…”"
  ],
  "Crystal ball": [
    "The ball shows a door with four locks.",
    "A misty message: “You will escape. Keep thinking.”",
    "It shows a future where you walk out smiling.",
    "Faint letters swirl: “One more push!”"
  ],
  "Old bed": [
    "Under the pillow: “Sweet dreams only for the clever.”",
    "A torn letter: “The golden key opens the last lock.”",
    "Under the mattress: “Do not look back.”",
    "A ghostly hand writes in the dust: “Almost there!”"
  ],
  "Portrait": [
    "The portrait winks. A note falls: “The mirror never lies.”",
    "Behind the frame: “You are stronger than the ghost.”",
    "A hidden panel reads: “The exit door awaits the bold.”",
    "The painted lady smiles: “Well done, brave learner.”"
  ]
};

const LIVES = 5;

const THEMES = [
  { v: "👻", title: "Escape the haunted house!", story: "{theme.story}" },
  { v: "🧛", title: "Escape the vampire's castle!", story: "The count locked the gate at sunset." },
  { v: "🧟", title: "Escape the zombie lab!", story: "The alarm sounded and the lab sealed itself." },
  { v: "🏴‍☠️", title: "Escape the pirate ship!", story: "The captain locked you below deck." },
  { v: "👽", title: "Escape the alien spaceship!", story: "You woke up aboard a strange ship." },
  { v: "🐉", title: "Escape the dragon's keep!", story: "The dragon is asleep, but not for long." },
  { v: "🧙‍♀️", title: "Escape the witch's cottage!", story: "The door vanished behind a spell." },
  { v: "🤖", title: "Escape the robot factory!", story: "The guard robot switched to lockdown." },
  { v: "🦖", title: "Escape the dinosaur museum!", story: "The bones came alive after closing time." },
  { v: "🐺", title: "Escape the wolf's cabin!", story: "A howl outside, and the latch dropped." },
  { v: "🦑", title: "Escape the sunken submarine!", story: "Water is rising and the hatch is jammed." },
 ];
/** A different theme from last time; each also re-tints the rooms. */
const pickTheme = () => {
  let last = -1;
  try { last = Number(localStorage.getItem("fl_last_theme") ?? -1); } catch {}
  let i = Math.floor(Math.random() * THEMES.length);
  if (i === last) i = (i + 1) % THEMES.length;
  try { localStorage.setItem("fl_last_theme", String(i)); } catch {}
  return { ...THEMES[i], hue: (i * 33) % 360 };
};

export default function EscapeRoom({ target, ask, onWin, onRestart }: SceneProps) {
  const counts = useMemo(() => AREAS.map((_, i) => Math.floor(target / 4) + (i < target % 4 ? 1 : 0)), [target]);
  const picks = useMemo(() => Object.fromEntries(Object.entries(CLUES).map(([k, v]) => [k, v[Math.floor(Math.random() * v.length)]])), []);
  const [solved, setSolved] = useState<Record<string, string>>({});
  const [lives, setLives] = useState(LIVES);
  const [areaIdx, setAreaIdx] = useState(0);
  const [scare, setScare] = useState(0);
  const [toast, setToast] = useState("");
  const [light, setLight] = useState({ x: 50, y: 50 });
  const [notes, setNotes] = useState(false);
  const [brief, setBrief] = useState(true);
  const [fx, setFx] = useState({ id: 0, ok: true, streak: 0 });
  const [theme] = useState(pickTheme);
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
    if (areaDone(a)) return say("🗝️ You already have this key. Try another room!");
    ask((ok) => {
      const streak = ok ? fx.streak + 1 : 0;
      setFx({ id: fx.id + 1, ok, streak });
      if (streak && streak % 3 === 0) setLives((l) => Math.min(LIVES, l + 1)); // three in a row relights a candle
      if (ok) {
        const obj = AREAS[a].objects[i];
        const clue = picks[obj.n] ?? "A faint whisper: “Keep going, you are close.”";
        setSolved((s) => ({ ...s, [id]: `${obj.e} ${obj.n}: ${clue}` }));
        const doneNow = Object.keys(solved).filter((k) => k.startsWith(`${a}-`)).length + 1 >= counts[a];
        if (doneNow) {
          say(`🗝️ You found the ${AREAS[a].key}! ${a < 3 ? "A new room is open…" : "The exit door is unlocked!"}`, 4500);
          if (a < 3) setTimeout(() => setAreaIdx(a + 1), 1800);
        } else say(`🔎 ${obj.n}: ${clue}`, 4500);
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
      <Festive />
      <Fx {...fx} />
      <div className="tint" style={{ background: `hsl(${theme.hue} 70% 50% / .16)` }} />
      <div className="flyers" aria-hidden><i>🦇</i><i>{theme.v}</i><i>🦇</i></div>
      <div className="moon">🌕</div>
      <div className="floor-line" />
      {area.objects.map((o, i) => {
        const done = !!solved[`${areaIdx}-${i}`];
        return (
          <button key={i} className={`hotspot ${done ? "done" : ""}`} style={{ left: `${10 + (i % 5) * 20}%`, top: `${i < 5 ? 36 : 57}%`, animationDelay: `${i * 70}ms` }} onClick={() => search(areaIdx, i)} title={o.n}>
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
      {scare > 0 && <div key={scare} className="scare"><span>{theme.v}</span></div>}
      {brief && (
        <div className="overlay">
          <div className="modal howto">
            <div style={{ fontSize: "2.6rem", textAlign: "center" }}>{theme.v}</div>
            <h2 style={{ fontSize: "1.3rem", textAlign: "center" }}>{theme.title}</h2>
            <p className="goal-line">The door slammed shut behind you! Search the <b>4 locked rooms</b>. Every object hides a riddle: answer <b>{target} riddles</b> to find the clues and <b>4 keys</b>, then unlock the exit door in the Hall.</p>
            <ol className="how">
              <li><span>🔎</span><div><b>Click an object</b> in the room (move your mouse: your lantern lights up the dark).</div></li>
              <li><span>🗝️</span><div><b>Right answer</b> = a clue. Finish a room to win its key and open the next room.</div></li>
              <li><span>🕯️</span><div><b>Wrong answer</b> = a candle blows out and {theme.v} appears! You have {LIVES} candles. 3 right in a row relights one.</div></li>
            </ol>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setBrief(false)}>Start the escape 🚪</button>
          </div>
        </div>
      )}
      {over && (
        <div className="overlay">
          <div className="modal" style={{ textAlign: "center" }}>
            <div style={{ fontSize: "3rem" }}>{theme.v}</div>
            <h2>All the candles went out!</h2>
            <p className="muted">You got caught. Don&apos;t worry, you can try again with fresh riddles.</p>
            <button className="btn btn-primary" onClick={onRestart}>Try again</button>
          </div>
        </div>
      )}
    </div>
  );
}
