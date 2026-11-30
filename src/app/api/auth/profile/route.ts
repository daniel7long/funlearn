import { NextResponse } from "next/server";
import { getSession, startSession, updateProfile } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const { name = "", username = "", password = "" } = await req.json().catch(() => ({}));
  const res = await updateProfile(user, { name: String(name), username: String(username), password: String(password) });
  if (typeof res === "string") return NextResponse.json({ error: res }, { status: 400 });
  await startSession(res); // cookie carries the username, so refresh it
  return NextResponse.json({ user: res });
}
