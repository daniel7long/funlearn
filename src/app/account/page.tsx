import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AccountForm from "@/components/AccountForm";

export default async function AccountPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/account");
  return <AccountForm user={user} />;
}
