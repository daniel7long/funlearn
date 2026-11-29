"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SUBJECTS, countUnits } from "@/lib/curriculum";
import { buildReport, downloadBlob } from "@/lib/report";
import { MODE_LABEL, type Attempt, type PublicUser } from "@/lib/types";

const fmt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export default function Records({ user }: { user: PublicUser }) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [busy, setBusy] = useState("");
  const [persistent, setPersistent] = useState(true);

  useEffect(() => {
    fetch("/api/progress").then((r) => r.json()).then((d) => setAttempts(d.attempts ?? [])).catch(() => setAttempts([]));
    fetch("/api/health").then((r) => r.json()).then((d) => setPersistent(!!d.persistent)).catch(() => {});
  }, []);

  if (!attempts) return <p className="muted">Loading…</p>;
  const totalTime = attempts.reduce((s, a) => s + a.durationSec, 0);
  const avgAcc = attempts.length ? attempts.reduce((s, a) => s + a.accuracy, 0) / attempts.length : 0;
  const units = new Set(attempts.map((a) => a.unitId)).size;

  async function pdf(a: Attempt) {
    setBusy(a.id);
    try {
      const r = await buildReport(a, user);
      downloadBlob(r.blob, r.filename);
    } finally { setBusy(""); }
  }

  return (
    <>
      {!persistent && (
        <div className="notice">Heads-up: this server has no database connected, so records may be reset when it restarts. See the README to connect one.</div>
      )}
      <div className="stats">
        <div className="card stat"><b>{units}</b>units completed</div>
        <div className="card stat"><b>{attempts.length}</b>games won</div>
        <div className="card stat"><b>{Math.round(avgAcc * 100)}%</b>average accuracy</div>
        <div className="card stat"><b>{fmt(totalTime)}</b>time played</div>
      </div>
      <div className="grid3" style={{ marginBottom: 24 }}>
        {SUBJECTS.map((s) => {
          const done = new Set(attempts.filter((a) => a.subject === s.id).map((a) => a.unitId)).size;
          const total = countUnits(s);
          return (
            <Link key={s.id} href={`/subjects/${s.id}`} className="card" style={{ color: "inherit" }}>
              <h3>{s.icon} {s.name}</h3>
              <div className="bar"><i style={{ width: `${(done / total) * 100}%` }} /></div>
              <div className="muted" style={{ marginTop: 6 }}>{done} / {total} units</div>
            </Link>
          );
        })}
      </div>
      <div className="card">
        <h2>History</h2>
        {attempts.length === 0 ? (
          <p className="muted">No games yet. <Link href="/#subjects">Pick a subject</Link> and win your first unit!</p>
        ) : (
          <div className="scroll-x">
            <table>
              <thead><tr><th>Date</th><th>Subject / unit</th><th>Mode</th><th>Accuracy</th><th>Time</th><th /></tr></thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.startedAt).toLocaleDateString("en-GB")}</td>
                    <td><b>{a.unitTitle}</b><div className="muted" style={{ fontSize: "0.8rem" }}>{a.chapterTitle}</div></td>
                    <td><span className={`pill ${a.mode === "escape" || a.mode === "survival" ? "orange" : ""}`}>{MODE_LABEL[a.mode] ?? a.mode}</span></td>
                    <td>{Math.round(a.accuracy * 100)}% <span className="muted">({a.correct}/{a.total})</span></td>
                    <td>{fmt(a.durationSec)}</td>
                    <td><button className="btn btn-secondary btn-sm" disabled={busy === a.id} onClick={() => pdf(a)}>{busy === a.id ? "…" : "PDF"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
