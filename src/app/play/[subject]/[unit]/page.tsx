import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { findUnit } from "@/lib/curriculum";
import GameClient from "@/components/GameClient";

export default async function PlayPage({ params }: { params: Promise<{ subject: string; unit: string }> }) {
  const { subject: sid, unit: uid } = await params;
  const found = findUnit(sid, uid);
  if (!found) notFound();
  const user = await getSession();
  if (!user) redirect(`/login?next=/play/${sid}/${uid}`);
  const next = found.flat[found.index + 1];
  return (
    <>
      <div className="crumbs">
        <Link href="/">Home</Link> › <Link href={`/subjects/${sid}`}>{found.subject.name}</Link> › {found.chapter.title}
      </div>
      <h1 style={{ fontSize: "1.6rem" }}>
        {found.unit.title} {found.unit.zh && <span className="muted" style={{ fontSize: "1rem" }}>{found.unit.zh}</span>}
      </h1>
      <GameClient
        user={user}
        subject={sid}
        chapter={{ id: found.chapter.id, title: found.chapter.title }}
        unit={found.unit}
        extraPoints={found.chapter.units.flatMap((u) => u.points)}
        nextHref={next ? `/play/${sid}/${next.unit.id}` : `/subjects/${sid}`}
      />
    </>
  );
}
