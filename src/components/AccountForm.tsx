"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicUser } from "@/lib/types";

export default function AccountForm({ user }: { user: PublicUser }) {
  const router = useRouter();
  const [saved, setSaved] = useState(user);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const renaming = username.trim() !== saved.username;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setOk("");
    try {
      const res = await fetch("/api/auth/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Something went wrong."); return; }
      setSaved(data.user); setName(data.user.name); setUsername(data.user.username); setPassword("");
      setOk("✓ Saved. Your learning records are kept.");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth card">
      <h1>My account</h1>
      <p className="muted">Change the name shown on the site, or your login username.</p>
      <form onSubmit={submit}>
        <label htmlFor="name">Display name</label>
        <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        <label htmlFor="u">Username (used to log in)</label>
        <input id="u" type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        {renaming && (
          <>
            <label htmlFor="p">Current password (needed to change username)</label>
            <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </>
        )}
        {error && <div className="error">{error}</div>}
        {ok && <div style={{ color: "var(--good)", fontWeight: 800, marginTop: 12 }}>{ok}</div>}
        <button className="btn btn-primary" style={{ width: "100%", marginTop: 18 }} disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </form>
    </div>
  );
}
