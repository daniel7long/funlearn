"use client";
/** Christmas decorations. They show from 1 December to 6 January. */
const DECOR: [string, number, number][] = [["🎄", 3, 46], ["⛄", 39, 82], ["🎁", 53, 24], ["🎄", 82, 80], ["🦌", 66, 17], ["🔔", 96, 22], ["🎅", 94, 76]];

export default function Festive() {
  const d = new Date();
  if (!(d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6))) return null;
  return (
    <div className="festive" aria-hidden>
      {DECOR.map(([e, x, y], i) => <span key={i} style={{ left: `${x}%`, top: `${y}%` }}>{e}</span>)}
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `-${(i * 1.3) % 9}s`, animationDuration: `${7 + (i % 5)}s` }}>❄</i>
      ))}
      <div className="lights">{Array.from({ length: 24 }, (_, i) => <b key={i} style={{ animationDelay: `${(i % 3) * 0.4}s` }} />)}</div>
    </div>
  );
}
