"use client";
import Fx from "./Fx";
import { useEffect, useRef, useState } from "react";
import type { SceneProps } from "./EscapeRoom";

export const MISSIONS = [
  { item: "🎁", title: "Birthday present", item_name: "Toy robot", story: "It's your best friend's birthday tomorrow! Earn enough gold coins to buy the Toy Robot from the Harbour Shop." },
  { item: "🧭", title: "The Golden Compass", item_name: "Golden Compass", story: "Captain Coral will only show you the way to the hidden treasure if you can buy the Golden Compass." },
  { item: "🌉", title: "Repair the bridge", item_name: "Bridge repair", story: "The village bridge is broken! Collect enough coins to pay the builders so everyone can cross again." },
  { item: "🚢", title: "Ticket to Treasure Island", item_name: "Ship ticket", story: "The treasure ship leaves at sunset. Earn enough coins to buy your ticket to Treasure Island." },
  { item: "🎂", title: "Surprise cake", item_name: "Cake ingredients", story: "Help the baker! Earn enough coins to buy the ingredients for a giant surprise cake for the whole village." },
  { item: "🐶", title: "Rescue the puppy", item_name: "Doghouse and food", story: "A lost puppy has no home! Earn enough coins to buy a cosy doghouse, a bowl and a big bag of food." },
  { item: "📚", title: "Island library", item_name: "Library books", story: "The island school has no books! Earn enough coins to fill the new library with stories and science books." },
  { item: "🚀", title: "Rocket to the Moon", item_name: "Rocket fuel", story: "Your rocket is ready, but the tank is empty! Earn enough coins to buy the rocket fuel and blast off." },
  { item: "🎪", title: "Village festival", item_name: "Festival kit", story: "The festival starts tonight! Earn enough coins to buy lanterns, music and games for the whole village." },
  { item: "🌱", title: "The magic garden", item_name: "Magic seeds", story: "The garden has dried up! Earn enough coins to buy magic seeds and a watering can to make it bloom again." },
];

/** Map positions. Each round puts 16 different islands on these spots. */
const SLOTS = Array.from({ length: 16 }, (_, i) => ({ x: 12 + (i % 4) * 25 + (Math.floor(i / 4) % 2) * 3, y: 25 + Math.floor(i / 4) * 15 }));
const SITES = [
  { e: "🏝️", n: "Palm Island" }, { e: "🌋", n: "Fire Mountain" }, { e: "🏰", n: "Old Fort" }, { e: "🐚", n: "Shell Beach" },
  { e: "⛰️", n: "Stone Peak" }, { e: "🏠", n: "Fisher Hut" }, { e: "🌴", n: "Jungle Camp" }, { e: "⚓", n: "Pirate Cove" },
  { e: "🗼", n: "Signal Tower" }, { e: "🐙", n: "Octopus Reef" }, { e: "🏺", n: "Old Ruins" }, { e: "🗿", n: "Moai Rock" },
  { e: "🦜", n: "Parrot Perch" }, { e: "🐢", n: "Turtle Bay" }, { e: "🦀", n: "Crab Cove" }, { e: "⛺", n: "Camp Ridge" },
  { e: "🌵", n: "Cactus Dunes" }, { e: "🌈", n: "Rainbow Falls" }, { e: "🍄", n: "Mushroom Grove" }, { e: "🔔", n: "Bell Hill" },
  { e: "🦈", n: "Shark Reef" }, { e: "🏯", n: "Pagoda Fort" }, { e: "🐳", n: "Whale Rock" }, { e: "🌺", n: "Flower Meadow" },
  { e: "🦩", n: "Flamingo Lagoon" }, { e: "🐊", n: "Croc Swamp" }, { e: "🌸", n: "Blossom Isle" }, { e: "❄️", n: "Frost Rock" }, { e: "🏜️", n: "Gold Desert" }, { e: "🐬", n: "Dolphin Bay" }, { e: "🦑", n: "Squid Deep" }, { e: "🪸", n: "Coral Garden" }, { e: "🎡", n: "Fun Pier" }, { e: "🛖", n: "Reed Village" }, { e: "🌲", n: "Pine Forest" }, { e: "🕌", n: "Sun Palace" }, { e: "🦚", n: "Peacock Park" }, { e: "🐘", n: "Elephant Ford" }, { e: "🦒", n: "Tall Plains" }, { e: "🌙", n: "Moon Cave" }, { e: "💎", n: "Crystal Mine" }, { e: "🛕", n: "Lost Temple" }, { e: "🪵", n: "Driftwood Point" }, { e: "🐝", n: "Honey Hill" }, { e: "🦭", n: "Seal Skerry" }, { e: "🏕️", n: "Scout Camp" }, { e: "🌻", n: "Sunny Field" }, { e: "🐉", n: "Dragon Ridge" },
];
const shuffled = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
const LAST_KEY = "fl_last_mission";
const pickMission = () => {
  let last = -1;
  try { last = Number(localStorage.getItem(LAST_KEY) ?? -1); } catch {}
  const options = MISSIONS.map((_, i) => i).filter((i) => i !== last);
  const i = options[Math.floor(Math.random() * options.length)];
  try { localStorage.setItem(LAST_KEY, String(i)); } catch {}
  return MISSIONS[i];
};

const COIN = 10;
const FINE = 5;

export default function TreasureHunt({ target, ask, onWin }: SceneProps) {
  const [mission] = useState(pickMission);
  const price = target * COIN;
  const [coins, setCoins] = useState(0);
  const [order] = useState(() => shuffled(SITES)); // 48 islands, each shown once before any repeats
  const [round, setRound] = useState(0);
  const [searched, setSearched] = useState<number[]>([]);
  const spots = SLOTS.map((p, i) => ({ ...p, ...order[(round * SLOTS.length + i) % order.length] }));
  const [ship, setShip] = useState({ x: 50, y: 92 });
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<{ id: number; t: string; bad: boolean } | null>(null);
  const [brief, setBrief] = useState(true);
  const [fx, setFx] = useState({ id: 0, ok: true, streak: 0 });
  const idRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (i: number) => {
    if (busy || brief) return;
    setBusy(true);
    setShip({ x: spots[i].x, y: spots[i].y + 10 });
    timer.current = setTimeout(() => {
      const opened = ask((ok) => {
        setBusy(false);
        idRef.current++;
        const streak = ok ? fx.streak + 1 : 0;
        const bonus = streak && streak % 3 === 0 ? FINE : 0;
        setFx({ id: fx.id + 1, ok, streak });
        if (ok) {
          setCoins((c) => c + COIN + bonus);
          if (searched.length + 1 >= SLOTS.length) { setRound((r) => r + 1); setSearched([]); } // fresh islands appear
          else setSearched((s) => [...s, i]);
          setPop({ id: idRef.current, t: `+${COIN + bonus} 💰 ${bonus ? "Streak bonus!" : "Treasure found!"}`, bad: false });
        } else {
          setCoins((c) => Math.max(0, c - FINE));
          setPop({ id: idRef.current, t: `🏴‍☠️ A pirate stole ${FINE} coins!`, bad: true });
        }
      });
      if (!opened) setBusy(false);
    }, 900);
  };

  const left = Math.max(0, price - coins);
  const pct = Math.min(100, (coins / price) * 100);
  return (
    <div className="treasure">
      <div className="waves" />
      <Fx {...fx} />
      <div className="flyers sea" aria-hidden><i>🐬</i><i>🐠</i><i>🕊️</i></div>
      {spots.map((s, i) => (
        <button key={`${round}-${i}`} className={`spot ${searched.includes(i) ? "done" : ""}`} style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${i * 50}ms` }} onClick={() => go(i)} disabled={busy}>
          <span className="emoji">{s.e}</span>
          <span className="label">{searched.includes(i) ? "✓ looted" : `❓ ${s.n}`}</span>
        </button>
      ))}
      <div className="ship" style={{ left: `${ship.x}%`, top: `${ship.y}%` }}><span>⛵</span></div>

      <div className="tr-top">
        <div className="hud-box mission">
          <div style={{ fontSize: "1.8rem", lineHeight: 1 }}>{mission.item}</div>
          <div><b>{mission.title}</b><div style={{ fontWeight: 600, fontSize: "0.78rem" }}>Cost: {price} 💰</div></div>
        </div>
        <div className="hud-box goal">
          💰 {coins} / {price} coins
          <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        </div>
      </div>

      <button className="buy btn btn-primary" disabled={left > 0 || busy} onClick={onWin}>
        {left > 0 ? `${mission.item} Need ${left} more coins. Click an island to find treasure!` : `${mission.item} Buy: ${mission.item_name}  (${price} 💰)`}
      </button>
      {pop && <div key={pop.id} className={`coin-pop ${pop.bad ? "bad" : ""}`}>{pop.t}</div>}

      {brief && (
        <div className="overlay">
          <div className="modal howto">
            <div style={{ fontSize: "2.6rem", textAlign: "center" }}>{mission.item}</div>
            <h2 style={{ fontSize: "1.3rem", textAlign: "center" }}>Your mission: {mission.title}</h2>
            <p className="goal-line">{mission.story}</p>
            <ol className="how">
              <li><span>🏝️</span><div><b>Click an island</b> on the map. Your ship sails there and you must solve a treasure puzzle.</div></li>
              <li><span>💰</span><div><b>Right answer</b> = <b>+{COIN} coins</b>. <b>Wrong answer</b> = a pirate steals {FINE} coins. 3 right in a row earns a bonus.</div></li>
              <li><span>{mission.item}</span><div>Collect <b>{price} coins</b>, then click the big <b>Buy</b> button at the bottom to finish the mission.</div></li>
            </ol>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setBrief(false)}>Set sail! ⛵</button>
          </div>
        </div>
      )}
    </div>
  );
}
