// Producer phones at /phones: each member's WhatsApp thread from the message log.
// Demo numbers are simulated here (tap 1 or 2); real numbers show their live WhatsApp messages.
import { NextRequest, NextResponse } from "next/server";
import { getMembers, handleMemberMessage } from "@/lib/orders";
import { store } from "@/lib/store";
import { logMessage, normalizePhone, phoneConversationId, recentMessages } from "@/lib/messaging";

export async function GET() {
  const [members, reset] = await Promise.all([getMembers(), store().get<{ at: string }>("meta", "reset")]);
  const since = reset?.at ?? "";
  const threads = await Promise.all(members.map((m) => (m.phone ? recentMessages(phoneConversationId(m.phone), 30) : Promise.resolve([]))));
  return NextResponse.json({
    members: members.map((m, i) => ({
      id: m.id, nameEn: m.nameEn, nameAr: m.nameAr, phone: m.phone,
      messages: threads[i].filter((x) => x.at > since).map((x) => ({
        id: x.id, at: x.at, body: x.body, channel: x.channel, direction: x.direction === "in" ? "from-phone" : "to-phone",
      })),
    })),
  });
}

export async function POST(req: NextRequest) {
  const { memberId, text, orderRef } = await req.json().catch(() => ({}));
  const member = (await getMembers()).find((m) => m.id === memberId);
  if (!member || typeof text !== "string" || !text.trim()) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const phone = normalizePhone(member.phone);
  const conversationId = phoneConversationId(phone);
  const meta = { role: "member" as const, memberId: member.id };
  await logMessage({ conversationId, channel: "simulated", direction: "in", phone, body: text.trim().slice(0, 200), ...meta });
  const reply = (await handleMemberMessage(phone, text, typeof orderRef === "string" ? orderRef : undefined)) ??
    "Reply 1 to accept, 2 to decline, or the number of boxes you can make. / رد بـ 1 للقبول أو 2 للاعتذار أو بعدد العلب.";
  // The reply is shown on the simulated phone only; it is not sent over WhatsApp.
  await logMessage({ conversationId, channel: "simulated", direction: "out", phone, body: reply, providerId: "simulated", ...meta });
  return NextResponse.json({ ok: true });
}
