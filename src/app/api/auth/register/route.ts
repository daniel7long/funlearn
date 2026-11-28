import { NextResponse } from "next/server";
import { createUser, startSession } from "@/lib/auth";

export async function POST(req: Request) {
  const { username = "", password = "", name = "" } = await req.json().catch(() => ({}));
  const res = await createUser(String(username), String(password), String(name));
  if (typeof res === "string") return NextResponse.json({ error: res }, { status: 400 });
  await startSession(res);
  return NextResponse.json({ user: res });
}
