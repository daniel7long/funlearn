"use client";
/** Emoji burst shown after each answer. Change `id` to replay. */
export default function Fx({ id, ok, streak }: { id: number; ok: boolean; streak: number }) {
  if (!id) return null;
  const set = ok ? ["✨", "⭐", "🎉", "💫"] : ["💨", "🦇", "💧"];
  return (
    <div key={id} className="fx" aria-hidden>
      {Array.from({ length: ok ? 24 : 9 }, (_, i) => (
        <i key={i} style={{ ["--a" as string]: `${i * 47}deg`, ["--d" as string]: `${90 + (i % 5) * 35}px` }}>{set[i % set.length]}</i>
      ))}
      {ok && streak > 1 && <b>🔥 {streak} in a row!</b>}
    </div>
  );
}
