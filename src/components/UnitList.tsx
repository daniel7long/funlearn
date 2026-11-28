"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Attempt, Subject } from "@/lib/types";

export default function UnitList({ subject }: { subject: Subject }) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  useEffect(() => {
    fetch("/api/progress")
      .then((r) => r.json())
      .then((d) => setAttempts(d.attempts ?? []))
      .catch(() => setAttempts([]));
  }, []);
  const best = (unitId: string) => {
    const a = (attempts ?? []).filter((x) => x.unitId === unitId);
    return a.length ? { n: a.length, acc: Math.max(...a.map((x) => x.accuracy)) } : null;
  };
  const total = subject.chapters.reduce((n, c) => n + c.units.length, 0);
  const done = subject.chapters.reduce((n, c) => n + c.units.filter((u) => best(u.id)).length, 0);
  return (
    <>
      <div className="card" style={{ margin: "16px 0 26px" }}>
        <b>{done} of {total} units completed</b>
        <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${(done / total) * 100}%` }} /></div>
      </div>
      {subject.chapters.map((c, ci) => (
        <section key={c.id} className="chapter">
          <h3>
            <span className="pill orange">Chapter {ci + 1}</span> {c.title} {c.zh && <span className="zh">{c.zh}</span>}
          </h3>
          <div className="units">
            {c.units.map((u, ui) => {
              const b = best(u.id);
              return (
                <Link key={u.id} href={`/play/${subject.id}/${u.id}`} className={`unit ${b ? "done" : ""}`}>
                  <span className="n">{ci + 1}.{ui + 1}</span>{u.title}
                  {u.zh && <span className="zh">{u.zh}</span>}
                  <div className="meta">
                    <span className="pill">~1 hour</span>
                    {b ? <span className="pill good">✓ best {Math.round(b.acc * 100)}%</span> : <span className="pill orange">Not played</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
