import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Records from "@/components/Records";

export default async function RecordsPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/records");
  return (
    <>
      <h1>My learning records</h1>
      <Records user={user} />
    </>
  );
}
