// Demo walkthrough helpers: restock before a run, and read one order's shares.
import { NextRequest, NextResponse } from "next/server";
import { orderStatus, restockMembers } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function POST() {
  await restockMembers();
  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  if (!/^HL-\d{4}$/.test(ref)) return NextResponse.json({ error: "Bad ref" }, { status: 400 });
  const o = await orderStatus(ref);
  return o ? NextResponse.json(o) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
