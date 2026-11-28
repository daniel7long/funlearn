import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getStore } from "./db";
import type { Attempt, PublicUser } from "./types";

interface UserRow { id: string; username: string; name: string; salt: string; hash: string; createdAt: number }

const COOKIE = "fl_session";
const MAX_AGE = 60 * 60 * 24 * 30;

const secret = () => process.env.AUTH_SECRET || "funlearn-dev-secret-change-me";
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (p: string) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");

function hashPassword(password: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, 32, (err, key) => (err ? reject(err) : resolve(key.toString("hex")))),
  );
}

const norm = (u: string) => u.trim().toLowerCase();
export const validUsername = (u: string) => /^[a-zA-Z0-9_.-]{3,24}$/.test(u);

export async function createUser(username: string, password: string, name: string): Promise<PublicUser | string> {
  if (!validUsername(username)) return "Username must be 3–24 letters, numbers, dots, dashes or underscores.";
  if (password.length < 6) return "Password must be at least 6 characters.";
  const store = getStore();
  const key = `user:${norm(username)}`;
  if (await store.get(key)) return "That username is already taken.";
  const salt = crypto.randomBytes(16).toString("hex");
  const row: UserRow = {
    id: crypto.randomUUID(),
    username: username.trim(),
    name: (name || username).trim().slice(0, 40),
    salt,
    hash: await hashPassword(password, salt),
    createdAt: Date.now(),
  };
  await store.set(key, row);
  return { id: row.id, username: row.username, name: row.name };
}

export async function checkLogin(username: string, password: string): Promise<PublicUser | null> {
  const row = await getStore().get<UserRow>(`user:${norm(username)}`);
  if (!row) return null;
  const h = await hashPassword(password, row.salt);
  const ok = h.length === row.hash.length && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(row.hash));
  return ok ? { id: row.id, username: row.username, name: row.name } : null;
}

export async function startSession(user: PublicUser) {
  const payload = b64(JSON.stringify({ u: user.username, exp: Date.now() + MAX_AGE * 1000 }));
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<PublicUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const { u, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (exp < Date.now()) return null;
    const row = await getStore().get<UserRow>(`user:${norm(u)}`);
    return row ? { id: row.id, username: row.username, name: row.name } : null;
  } catch {
    return null;
  }
}

export async function loadAttempts(userId: string): Promise<Attempt[]> {
  return (await getStore().get<Attempt[]>(`progress:${userId}`)) ?? [];
}

export async function saveAttempt(userId: string, attempt: Attempt) {
  const all = await loadAttempts(userId);
  all.unshift(attempt);
  await getStore().set(`progress:${userId}`, all.slice(0, 300));
}
