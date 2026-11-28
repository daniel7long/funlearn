import { NextResponse } from "next/server";
import { checkLogin, startSession } from "@/lib/auth";

export async function POST(req: Request) {
  const { username = "", password = "" } = await req.json().catch(() => ({}));
  const user = await checkLogin(String(username), String(password));
  if (!user) return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
  await startSession(user);
  return NextResponse.json({ user });
}
