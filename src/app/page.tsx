import Link from "next/link";
import { SUBJECTS, countUnits } from "@/lib/curriculum";
import { getSession } from "@/lib/auth";

export default async function Home() {
  const user = await getSession();
  return (
    <>
      <section className="hero">
        <div>
          <span className="pill orange">Learn by playing</span>
          <h1>Solve to <em>escape</em>, play to <span>win</span>!</h1>
          <p>
            Escape a haunted house or hunt for pirate treasure, but every clue and every coin is a question.
            Master English, Mathematics and Science one unit at a time and collect a PDF report of your progress.
          </p>
          <div className="cta">
            {user ? (
              <Link className="btn btn-primary" href="#subjects">Choose a subject</Link>
            ) : (
              <>
                <Link className="btn btn-primary" href="/login?mode=register">Start playing – it&apos;s free</Link>
                <Link className="btn btn-ghost" href="/login">I have an account</Link>
              </>
            )}
          </div>
        </div>
        <div className="hero-art" aria-hidden>
          <div className="sun" />
          <div className="zombie" />
          <div className="crystal" />
          <div className="steve" />
          <div className="ground" />
        </div>
      </section>

      <h2 className="section-title" id="subjects">Pick your adventure</h2>
      <div className="grid3">
        {SUBJECTS.map((s) => (
          <Link key={s.id} href={`/subjects/${s.id}`} className={`card subject-card ${s.id}`}>
            <div className="icon">{s.icon}</div>
            <h3>{s.name}</h3>
            <div className="muted">{s.tagline}</div>
            <div>
              <span className="pill">{s.chapters.length} chapters</span>{" "}
              <span className="pill orange">{countUnits(s)} units</span>
            </div>
          </Link>
        ))}
      </div>

      <h2 className="section-title">How it works</h2>
      <div className="steps">
        <div className="card"><h3>Pick a unit</h3><p className="muted">Each subject has chapters, and each chapter has units of about an hour of learning.</p></div>
        <div className="card"><h3>Choose a mode</h3><p className="muted"><b>Escape Room:</b> solve riddles to find the keys. <b>Treasure Hunt:</b> earn coins to complete a mission.</p></div>
        <div className="card"><h3>Answer questions</h3><p className="muted">Click objects and islands to get a puzzle, then click the right answer. About 16 right answers win the unit.</p></div>
        <div className="card"><h3>Get your report</h3><p className="muted">After every win you get a PDF with key facts, accuracy and the time you spent on each question.</p></div>
      </div>
    </>
  );
}
