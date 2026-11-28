import AuthForm from "@/components/AuthForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string }> }) {
  const sp = await searchParams;
  return <AuthForm initialMode={sp.mode === "register" ? "register" : "login"} next={sp.next && sp.next.startsWith("/") ? sp.next : "/"} />;
}
