import { NextResponse } from "next/server";
import { getSession, loadAttempts, saveAttempt } from "@/lib/auth";
import type { Attempt } from "@/lib/types";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ attempts: await loadAttempts(user.id) });
}

export async function POST(req: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const a = (await req.json().catch(() => null)) as Attempt | null;
  if (!a || !Array.isArray(a.records) || !a.unitId || !a.subject) return NextResponse.json({ error: "Bad attempt" }, { status: 400 });
  const records = a.records.slice(0, 200).map((r) => ({
    prompt: String(r.prompt).slice(0, 400),
    options: (r.options ?? []).slice(0, 6).map((o) => String(o).slice(0, 200)),
    answer: Number(r.answer),
    chosen: Number(r.chosen),
    correct: !!r.correct,
    timeMs: Math.max(0, Math.min(3_600_000, Number(r.timeMs) || 0)),
  }));
  const correct = records.filter((r) => r.correct).length;
  const attempt: Attempt = {
    id: crypto.randomUUID(),
    subject: String(a.subject),
    chapterId: String(a.chapterId),
    unitId: String(a.unitId),
    unitTitle: String(a.unitTitle).slice(0, 120),
    chapterTitle: String(a.chapterTitle).slice(0, 120),
    mode: (["escape", "treasure", "survival", "creative"] as const).includes(a.mode) ? a.mode : "escape",
    startedAt: Number(a.startedAt) || Date.now(),
    durationSec: Math.max(0, Math.round(Number(a.durationSec) || 0)),
    target: Number(a.target) || 15,
    correct,
    total: records.length,
    accuracy: records.length ? correct / records.length : 0,
    records,
  };
  await saveAttempt(user.id, attempt);
  return NextResponse.json({ attempt });
}
