"use client";
import Fx from "./Fx";
import Festive from "./Festive";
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
  { item: "🦕", title: "Dino egg rescue", item_name: "Warm nest", story: "A dinosaur egg is getting cold! Follow the trail and bring back a warm nest." },
  { item: "🤖", title: "Fix the robot", item_name: "Spare battery", story: "Your robot friend has run out of power. Reach the workshop for a new battery." },
  { item: "🧙", title: "The wizard's wand", item_name: "Magic wand", story: "The young wizard lost her wand. Walk the trail and win a new one." },
  { item: "🏆", title: "Champion's cup", item_name: "Golden cup", story: "The great race is on! Finish the route to claim the Golden Cup." },
  { item: "🐼", title: "Feed the panda", item_name: "Bamboo basket", story: "A hungry panda is waiting at the end of the trail with an empty bowl." },
  { item: "🎸", title: "School concert", item_name: "New guitar", story: "The concert is tonight and the band needs a guitar." },
  { item: "🛸", title: "Alien visitor", item_name: "Star map", story: "A friendly alien is lost. Find a star map to guide it home." },
  { item: "🍕", title: "Pizza party", item_name: "Giant pizza", story: "The class won a party! Collect the pizza at the end of the route." },
  { item: "❄️", title: "Snow village", item_name: "Winter coats", story: "The mountain village is freezing. Deliver warm coats." },
  { item: "👑", title: "The lost crown", item_name: "Royal crown", story: "The queen's crown is missing. Track it down before the ball." },
];

/** Map positions. Each round puts 16 different islands on these spots. */
/** 12 stepping stones on one winding route (percent of the board). */
const SLOTS = [[8,68],[20,74],[31,62],[23,45],[14,32],[30,27],[44,34],[47,56],[59,70],[73,62],[72,35],[89,32]].map(([x, y]) => ({ x, y }));
const ROUTE = "M" + SLOTS.map((p) => `${p.x} ${p.y}`).join(" L");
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

export default function TreasureHunt({ target, ask, onWin }: SceneProps) {
  const [mission] = useState(pickMission);
  const [sites] = useState(() => shuffled(SITES).slice(0, SLOTS.length));
  const [pos, setPos] = useState(0); // steps completed
  const [coins, setCoins] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<{ id: number; t: string; bad: boolean } | null>(null);
  const [fx, setFx] = useState({ id: 0, ok: true, streak: 0 });
  const [brief, setBrief] = useState(true);
  const done = pos >= target;
  const here = pos === 0 ? { x: 3, y: 82 } : SLOTS[pos - 1];

  const go = (i: number) => {
    if (busy || brief || i !== pos) return;
    setBusy(true);
    const opened = ask((ok) => {
      setBusy(false);
      const streak = ok ? fx.streak + 1 : 0;
      const id = fx.id + 1;
      setFx({ id, ok, streak });
      if (ok) {
        setCoins((c) => c + COIN);
        setPos((p) => p + 1);
        setPop({ id, t: `+${COIN} 💰 One step forward!`, bad: false });
      } else {
        setPos((p) => Math.max(0, p - 1));
        setPop({ id, t: pos ? "↩️ Back one step. Your coins are safe." : "Try again. Your coins are safe.", bad: true });
      }
    });
    if (!opened) setBusy(false);
  };

  return (
    <div className="treasure">
      <Festive />
      <Fx {...fx} />
      <svg className="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d={ROUTE} />
      </svg>
      {SLOTS.map((p, i) => (
        <button key={i} className={`stone ${i < pos ? "done" : i === pos ? "next" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} onClick={() => go(i)} disabled={busy || i !== pos} aria-label={`Step ${i + 1}: ${sites[i].n}`}>
          <b>{i < pos ? "⭐" : i + 1}</b>
          {i === pos && <span>{sites[i].e} {sites[i].n}</span>}
        </button>
      ))}
      <div className="walker" style={{ left: `${here.x}%`, top: `${here.y}%` }}>🧒</div>

      <div className="tr-top">
        <div className="hud-box mission">
          <div style={{ fontSize: "1.8rem", lineHeight: 1 }}>{mission.item}</div>
          <div><b>{mission.title}</b><div style={{ fontWeight: 600, fontSize: "0.78rem" }}>Step {pos} of {target}</div></div>
        </div>
        <div className="hud-box goal">
          💰 {coins} coins
          <div className="bar"><i style={{ width: `${(pos / target) * 100}%` }} /></div>
        </div>
      </div>

      <button className="buy btn btn-primary" disabled={!done || busy} onClick={onWin}>
        {done ? `${mission.item} Claim: ${mission.item_name}` : `${mission.item} ${target - pos} steps to go. Tap stone ${pos + 1}!`}
      </button>
      {pop && <div key={pop.id} className={`coin-pop ${pop.bad ? "bad" : ""}`}>{pop.t}</div>}

      {brief && (
        <div className="overlay">
          <div className="modal howto">
            <div style={{ fontSize: "2.6rem", textAlign: "center" }}>{mission.item}</div>
            <h2 style={{ fontSize: "1.3rem", textAlign: "center" }}>Your mission: {mission.title}</h2>
            <p className="goal-line">{mission.story}</p>
            <ol className="how">
              <li><span>👣</span><div><b>Tap the glowing stone</b> and solve its puzzle. The route has <b>{target} steps</b>.</div></li>
              <li><span>💰</span><div><b>Right answer</b> = one step forward and +{COIN} coins. <b>Wrong answer</b> = go back one step. You keep your coins.</div></li>
              <li><span>{mission.item}</span><div>Reach the last stone, then click <b>Claim</b>.</div></li>
            </ol>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setBrief(false)}>Start the trail 👣</button>
          </div>
        </div>
      )}
    </div>
  );
}
