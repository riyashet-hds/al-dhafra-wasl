import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { store, storeKind } from "@/lib/store";
import { aiMode } from "@/lib/agent";
import { twilioConfigured } from "@/lib/whatsapp";
import { AllocationRow, getMembers, Order, resetDemoData, setAllocationStatus, updateMember } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const s = store();
  const [members, orders, allocations, testLogs] = await Promise.all([
    getMembers(), s.list<Order>("orders"), s.list<AllocationRow>("allocations"), s.list("test_logs"),
  ]);
  const mode = { ai: aiMode(), storage: storeKind(), whatsapp: twilioConfigured() ? "twilio" : "simulated (/phones)" };
  return NextResponse.json({ mode, members, orders: orders.reverse(), allocations, testLogs: testLogs.reverse() });
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === "member") {
      const patch: Record<string, unknown> = {};
      if (typeof body.phone === "string") patch.phone = body.phone;
      if (body.stockBoxes != null) patch.stockBoxes = Math.max(0, Math.floor(Number(body.stockBoxes)));
      return NextResponse.json(await updateMember(String(body.id), patch));
    }
    if (body.action === "reset") {
      await resetDemoData();
      return NextResponse.json({ ok: true });
    }
    if (body.action === "allocation" && ["pending", "accepted", "declined"].includes(body.status)) {
      await setAllocationStatus(String(body.id), body.status);
      return NextResponse.json({ ok: true });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
