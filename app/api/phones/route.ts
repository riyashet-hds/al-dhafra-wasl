// Simulated producer phones for demo mode (no Twilio): read messages sent to member numbers, reply 1 or 2.
import { NextRequest, NextResponse } from "next/server";
import { getMembers, handleProducerReply } from "@/lib/orders";
import { store } from "@/lib/store";
import { normalizePhone, OutboxMessage, recordSimulated } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET() {
  const [members, outbox] = await Promise.all([getMembers(), store().list<OutboxMessage>("outbox")]);
  return NextResponse.json({
    members: members.map((m) => ({ id: m.id, nameEn: m.nameEn, nameAr: m.nameAr, phone: m.phone, messages: outbox.filter((o) => o.phone === normalizePhone(m.phone)).slice(-30) })),
  });
}

export async function POST(req: NextRequest) {
  const { memberId, text, orderRef } = await req.json().catch(() => ({}));
  const member = (await getMembers()).find((m) => m.id === memberId);
  if (!member || typeof text !== "string" || !text.trim()) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  await recordSimulated(member.phone, "from-phone", text.trim().slice(0, 200));
  const ack = (await handleProducerReply(member.phone, text, typeof orderRef === "string" ? orderRef : undefined)) ??
    "Reply 1 to accept or 2 to decline a pending share. / رد بـ 1 للقبول أو 2 للاعتذار.";
  await recordSimulated(member.phone, "to-phone", ack);
  return NextResponse.json({ ok: true });
}
