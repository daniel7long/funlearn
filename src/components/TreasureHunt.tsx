"use client";
import { useEffect, useRef, useState } from "react";
import type { SceneProps } from "./EscapeRoom";

export const MISSIONS = [
  { item: "🎁", title: "Birthday present", item_name: "Toy robot", story: "It's your best friend's birthday tomorrow! Earn enough gold coins to buy the Toy Robot from the Harbour Shop." },
  { item: "🧭", title: "The Golden Compass", item_name: "Golden Compass", story: "Captain Coral will only show you the way to the hidden treasure if you can buy the Golden Compass." },
  { item: "🌉", title: "Repair the bridge", item_name: "Bridge repair", story: "The village bridge is broken! Collect enough coins to pay the builders so everyone can cross again." },
  { item: "🚢", title: "Ticket to Treasure Island", item_name: "Ship ticket", story: "The treasure ship leaves at sunset. Earn enough coins to buy your ticket to Treasure Island." },
  { item: "🎂", title: "Surprise cake", item_name: "Cake ingredients", story: "Help the baker! Earn enough coins to buy the ingredients for a giant surprise cake for the whole village." },
];

const SPOTS = [
  { e: "🏝️", n: "Palm Island", x: 14, y: 26 }, { e: "🌋", n: "Fire Mountain", x: 40, y: 16 }, { e: "🏰", n: "Old Fort", x: 70, y: 24 },
  { e: "🐚", n: "Shell Beach", x: 86, y: 52 }, { e: "⛰️", n: "Stone Peak", x: 58, y: 48 }, { e: "🏠", n: "Fisher Hut", x: 28, y: 52 },
  { e: "🌴", n: "Jungle Camp", x: 10, y: 74 }, { e: "⚓", n: "Pirate Cove", x: 46, y: 76 },
];
const COIN = 10;
const FINE = 5;

export default function TreasureHunt({ target, ask, onWin }: SceneProps) {
  const [mission] = useState(() => MISSIONS[Math.floor(Math.random() * MISSIONS.length)]);
  const price = target * COIN;
  const [coins, setCoins] = useState(0);
  const [searched, setSearched] = useState<number[]>([]);
  const [ship, setShip] = useState({ x: 50, y: 92 });
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<{ id: number; t: string; bad: boolean } | null>(null);
  const [brief, setBrief] = useState(true);
  const idRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (i: number) => {
    if (busy || brief) return;
    setBusy(true);
    setShip({ x: SPOTS[i].x, y: SPOTS[i].y + 10 });
    timer.current = setTimeout(() => {
      const opened = ask((ok) => {
        setBusy(false);
        idRef.current++;
        if (ok) {
          setCoins((c) => c + COIN);
          setSearched((s) => (s.length + 1 >= SPOTS.length ? [] : [...s, i]));
          setPop({ id: idRef.current, t: `+${COIN} 💰 Treasure found!`, bad: false });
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
      {SPOTS.map((s, i) => (
        <button key={i} className={`spot ${searched.includes(i) ? "done" : ""}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} onClick={() => go(i)} disabled={busy}>
          <span className="emoji">{s.e}</span>
          <span className="label">{searched.includes(i) ? "✓ looted" : `❓ ${s.n}`}</span>
        </button>
      ))}
      <div className="ship" style={{ left: `${ship.x}%`, top: `${ship.y}%` }}>⛵</div>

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
              <li><span>💰</span><div><b>Right answer</b> = <b>+{COIN} coins</b>. <b>Wrong answer</b> = a pirate steals {FINE} coins.</div></li>
              <li><span>{mission.item}</span><div>Collect <b>{price} coins</b>, then click the big <b>Buy</b> button at the bottom to finish the mission.</div></li>
            </ol>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setBrief(false)}>Set sail! ⛵</button>
          </div>
        </div>
      )}
    </div>
  );
}
