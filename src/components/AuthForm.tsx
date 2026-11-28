"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthForm({ initialMode, next }: { initialMode: "login" | "register"; next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth card">
      <h1>{mode === "login" ? "Welcome back!" : "Create your account"}</h1>
      <p className="muted">{mode === "login" ? "Log in to continue your adventure." : "Your learning records are saved to your account."}</p>
      <div className="tabs">
        <button type="button" className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>Log in</button>
        <button type="button" className={mode === "register" ? "on" : ""} onClick={() => setMode("register")}>Sign up</button>
      </div>
      <form onSubmit={submit}>
        {mode === "register" && (
          <>
            <label htmlFor="name">Your name</label>
            <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Joseph" maxLength={40} />
          </>
        )}
        <label htmlFor="u">Username</label>
        <input id="u" type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        <label htmlFor="p">Password</label>
        <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={6} />
        {error && <div className="error">{error}</div>}
        <button className="btn btn-primary" style={{ width: "100%", marginTop: 18 }} disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
    </div>
  );
}
