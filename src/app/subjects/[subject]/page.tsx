import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getSubject } from "@/lib/curriculum";
import UnitList from "@/components/UnitList";

export default async function SubjectPage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject: id } = await params;
  const subject = getSubject(id);
  if (!subject) notFound();
  const user = await getSession();
  if (!user) redirect(`/login?next=/subjects/${id}`);
  return (
    <>
      <div className="crumbs"><Link href="/">Home</Link> › {subject.name}</div>
      <h1>{subject.icon} {subject.name}</h1>
      <p className="muted">{subject.tagline}. Pick a unit to start a game.</p>
      <UnitList subject={subject} />
    </>
  );
}
