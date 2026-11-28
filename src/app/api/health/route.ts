import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";

export async function GET() {
  const s = getStore();
  return NextResponse.json({ storage: s.mode, persistent: s.persistent });
}
