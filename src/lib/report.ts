import { MODE_LABEL, type Attempt, type PublicUser } from "./types";
import { findUnit } from "./curriculum";

const ORANGE: [number, number, number] = [255, 122, 0];
const SKY: [number, number, number] = [56, 189, 248];
const INK: [number, number, number] = [31, 42, 68];
const GREEN: [number, number, number] = [34, 160, 90];
const RED: [number, number, number] = [220, 70, 60];

async function fontB64(url: string): Promise<string> {
  const buf = await (await fetch(url)).arrayBuffer();
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const fmtTime = (ms: number) => (ms >= 60000 ? `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s` : `${(ms / 1000).toFixed(1)}s`);

/** Builds the unit summary report and returns the PDF as a Blob. */
export async function buildReport(attempt: Attempt, user: PublicUser): Promise<{ blob: Blob; filename: string }> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const [reg, bold] = await Promise.all([fontB64("/fonts/DejaVuSans.ttf"), fontB64("/fonts/DejaVuSans-Bold.ttf")]);
  doc.addFileToVFS("DejaVuSans.ttf", reg);
  doc.addFileToVFS("DejaVuSans-Bold.ttf", bold);
  doc.addFont("DejaVuSans.ttf", "DV", "normal");
  doc.addFont("DejaVuSans-Bold.ttf", "DV", "bold");

  const PW = 210, M = 16, CW = PW - M * 2;
  let y = 0;
  const setFont = (style: "normal" | "bold", size: number, color: [number, number, number] = INK) => {
    doc.setFont("DV", style); doc.setFontSize(size); doc.setTextColor(...color);
  };
  const ensure = (h: number) => {
    if (y + h > 285) { doc.addPage(); y = 18; }
  };

  // Header band
  doc.setFillColor(...ORANGE); doc.rect(0, 0, PW, 34, "F");
  doc.setFillColor(...SKY); doc.rect(0, 34, PW, 3, "F");
  setFont("bold", 20, [255, 255, 255]); doc.text("FunLearn", M, 16);
  setFont("normal", 11, [255, 255, 255]); doc.text("Unit Summary Report", M, 24);
  setFont("normal", 9, [255, 255, 255]);
  doc.text(new Date(attempt.startedAt + attempt.durationSec * 1000).toLocaleString("en-GB"), PW - M, 16, { align: "right" });
  doc.text(`Learner: ${user.name}`, PW - M, 24, { align: "right" });
  y = 46;

  const subjectName = ({ english: "English", math: "Mathematics", science: "Science" } as Record<string, string>)[attempt.subject] ?? attempt.subject;
  setFont("bold", 15); doc.text(doc.splitTextToSize(attempt.unitTitle, CW), M, y);
  y += doc.splitTextToSize(attempt.unitTitle, CW).length * 7;
  setFont("normal", 10, [90, 100, 125]);
  doc.text(`${subjectName}  ·  ${attempt.chapterTitle}  ·  ${MODE_LABEL[attempt.mode] ?? attempt.mode}`, M, y);
  y += 9;

  // Performance cards
  const total = attempt.records.length;
  const totalMs = attempt.records.reduce((s, r) => s + r.timeMs, 0);
  const avg = total ? totalMs / total : 0;
  const cards: [string, string][] = [
    ["Accuracy", `${Math.round(attempt.accuracy * 100)}%`],
    ["Correct answers", `${attempt.correct} / ${total}`],
    ["Avg. time per question", fmtTime(avg)],
    ["Total play time", fmtTime(attempt.durationSec * 1000)],
  ];
  const cw = (CW - 9) / 4;
  cards.forEach(([label, val], i) => {
    const x = M + i * (cw + 3);
    doc.setFillColor(i % 2 ? 232 : 255, i % 2 ? 246 : 241, i % 2 ? 254 : 226); doc.roundedRect(x, y, cw, 20, 2.5, 2.5, "F");
    setFont("bold", 15, i % 2 ? [8, 120, 180] : [210, 90, 0]); doc.text(val, x + cw / 2, y + 9, { align: "center" });
    setFont("normal", 7.5, [90, 100, 125]); doc.text(label, x + cw / 2, y + 16, { align: "center" });
  });
  y += 28;

  // Time chart
  if (total) {
    setFont("bold", 11.5); doc.text("Time spent on each question", M, y); y += 5;
    const max = Math.max(...attempt.records.map((r) => r.timeMs), 1000);
    const bw = Math.min(9, (CW - 4) / total - 1);
    const h = 28;
    doc.setDrawColor(210, 215, 225); doc.line(M, y + h, M + CW, y + h);
    attempt.records.forEach((r, i) => {
      const bh = Math.max(1, (r.timeMs / max) * (h - 3));
      doc.setFillColor(...(r.correct ? GREEN : RED));
      doc.rect(M + 2 + i * (bw + 1), y + h - bh, bw, bh, "F");
    });
    setFont("normal", 7, [90, 100, 125]);
    doc.text(`Tallest bar = ${fmtTime(max)}   ·   green = correct, red = incorrect`, M, y + h + 5);
    y += h + 12;
  }

  // Key content
  const unit = findUnit(attempt.subject, attempt.unitId)?.unit;
  if (unit) {
    ensure(20);
    setFont("bold", 12); doc.setTextColor(...ORANGE); doc.text("Key content of this unit", M, y);
    doc.setFillColor(...SKY); doc.rect(M, y + 1.8, 28, 0.9, "F"); y += 8;
    const tw = 54;
    for (const p of unit.points) {
      const dl = doc.splitTextToSize(p.d, CW - tw - 4);
      doc.setFont("DV", "bold"); doc.setFontSize(9);
      const tl = doc.splitTextToSize(p.t, tw);
      const h = Math.max(dl.length, tl.length) * 4.4 + 2;
      ensure(h);
      setFont("bold", 9, INK); doc.text(tl, M, y);
      setFont("normal", 9, [60, 70, 95]); doc.text(dl, M + tw + 4, y);
      y += h;
      doc.setDrawColor(238, 240, 245); doc.line(M, y - 1.4, M + CW, y - 1.4);
    }
    y += 5;
  }

  // Question log
  ensure(24);
  setFont("bold", 12); doc.setTextColor(...ORANGE); doc.text("Question by question", M, y);
  doc.setFillColor(...SKY); doc.rect(M, y + 1.8, 28, 0.9, "F"); y += 8;
  attempt.records.forEach((r, i) => {
    setFont("bold", 8.5, INK); // measure with the same font used to draw
    const pl = doc.splitTextToSize(`${i + 1}. ${r.prompt}`, CW - 34);
    const mine = r.options[r.chosen] ?? "—", right = r.options[r.answer] ?? "";
    setFont("normal", 8.5);
    const al = doc.splitTextToSize(r.correct ? `Answer: ${right}` : `Your answer: ${mine}   ·   Correct: ${right}`, CW - 37);
    const h = (pl.length + al.length) * 4 + 4;
    ensure(h);
    setFont("bold", 8.5, INK); doc.text(pl, M, y);
    setFont("normal", 8.5, r.correct ? GREEN : RED); doc.text(al, M + 3, y + pl.length * 4);
    setFont("bold", 8.5, r.correct ? GREEN : RED); doc.text(r.correct ? "Correct" : "Incorrect", PW - M, y, { align: "right" });
    setFont("normal", 8, [90, 100, 125]); doc.text(fmtTime(r.timeMs), PW - M, y + 4, { align: "right" });
    y += h;
  });

  // Footer
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    setFont("normal", 8, [140, 150, 170]);
    doc.text(`FunLearn · ${user.name} · Page ${i} of ${pages}`, PW / 2, 292, { align: "center" });
  }
  const safe = attempt.unitTitle.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40);
  return { blob: doc.output("blob"), filename: `FunLearn-${subjectName}-${safe}.pdf` };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
