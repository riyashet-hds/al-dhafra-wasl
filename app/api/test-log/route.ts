import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { store } from "@/lib/store";

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const entry = {
    id: randomUUID(),
    savedAt: new Date().toISOString(),
    name: str(b.name, 100),
    role: str(b.role, 50),
    start: str(b.start, 40),
    end: str(b.end, 40),
    rating: Math.min(5, Math.max(1, Math.round(Number(b.rating) || 0))),
    quote: str(b.quote, 1000),
    wouldUse: b.wouldUse === "y" ? "y" : "n",
  };
  if (!entry.name || !entry.role || !entry.start || !entry.end || !Number(b.rating)) {
    return NextResponse.json({ error: "Name, role, start, end and rating are required" }, { status: 400 });
  }
  await store().put("test_logs", entry.id, entry);
  return NextResponse.json({ ok: true, id: entry.id });
}
