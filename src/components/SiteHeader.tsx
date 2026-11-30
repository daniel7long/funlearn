import Link from "next/link";
import { getSession } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

export default async function SiteHeader() {
  const user = await getSession();
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="logo"><span className="cube" /> FunLearn</Link>
        <nav className="nav">
          <Link href="/#subjects">Subjects</Link>
          {user ? (
            <>
              <Link href="/records">My records</Link>
              <Link href="/account">Account</Link>
              <span className="who">Hi, {user.name}</span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login">Log in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
