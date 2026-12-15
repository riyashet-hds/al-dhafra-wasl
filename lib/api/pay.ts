// Demo checkout for the 30% deposit: read the order, then mark the deposit paid. No money moves.
import { NextRequest, NextResponse } from "next/server";
import { checkoutView, payDeposit } from "@/lib/orders";

const REF = /^HL-\d{4}$/;

export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  if (!REF.test(ref)) return NextResponse.json({ error: "Bad ref" }, { status: 400 });
  const v = await checkoutView(ref);
  return v ? NextResponse.json(v) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST(req: NextRequest) {
  const { ref, method } = await req.json().catch(() => ({}));
  if (typeof ref !== "string" || !REF.test(ref)) return NextResponse.json({ error: "Bad ref" }, { status: 400 });
  const r = await payDeposit(ref, ["card", "bank", "cheque"].includes(method) ? method : "card");
  return r.ok ? NextResponse.json(r) : NextResponse.json(r, { status: 404 });
}
