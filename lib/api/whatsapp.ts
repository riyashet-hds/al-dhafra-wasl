// WhatsApp webhook (Twilio sandbox now; see lib/messaging.ts for switching provider).
// 1. Verify the signature. 2. Ignore duplicate message ids. 3. Log the message.
// 4. Members (their number is on a member in /admin) get the producer flow: 1/2, accept/decline, نعم/لا, my balance / رصيدي.
//    Anyone else talks to Hadi, the same agent and tools as /chat.
// Work happens after the response, so Twilio's 15-second timeout never fires; replies go out through send().
import { after } from "next/server";
import { chat } from "@/lib/agent";
import { handleMemberMessage, memberByPhone } from "@/lib/orders";
import { store } from "@/lib/store";
import QRCode from "qrcode";
import { InboundMessage, logMessage, phoneConversationId, receive, send, twilioConfigured } from "@/lib/messaging";

export async function handleInbound(msg: InboundMessage) {
  const conversationId = phoneConversationId(msg.from);
  const member = await memberByPhone(msg.from);
  const meta = member ? { role: "member" as const, memberId: member.id } : { role: "buyer" as const };
  await logMessage({ conversationId, channel: "whatsapp", direction: "in", phone: msg.from, body: msg.body, providerId: msg.id, ...meta });

  let reply: string;
  if (!msg.body) {
    reply = "I can only read text messages for now. / أستطيع قراءة الرسائل النصية فقط حالياً.";
  } else if (member) {
    reply = (await handleMemberMessage(msg.from, msg.body))!;
  } else {
    try {
      reply = await chat(conversationId, "whatsapp", msg.body);
    } catch (e) {
      console.error("[whatsapp] agent error", e);
      reply = "Sorry, something went wrong. Please try again. / عذراً، حدث خطأ. حاول مرة أخرى.";
    }
  }
  await send(msg.from, reply, meta);
}

export async function POST(req: Request) {
  const r = await receive(req);
  if (!r.ok) return r.response;
  for (const msg of r.messages) {
    // Twilio retries when it gets no answer in time: handle each MessageSid once.
    const fresh = await store().insertIfAbsent("processed_messages", msg.id, { at: new Date().toISOString() });
    if (!fresh) continue;
    after(() => handleInbound(msg).catch((e) => console.error("[whatsapp] inbound failed", e)));
  }
  return r.ack();
}

/** GET /api/whatsapp: how to join the Twilio WhatsApp sandbox (number, join code, QR), for the home page and /chat. */
export async function GET() {
  const from = (process.env.TWILIO_WHATSAPP_FROM ?? "").trim().replace(/^whatsapp:/, "");
  const raw = (process.env.TWILIO_SANDBOX_JOIN_CODE ?? process.env.NEXT_PUBLIC_SANDBOX_JOIN ?? "").trim();
  const join = raw ? (/^join\s/i.test(raw) ? raw.replace(/^join\s+/i, "join ") : `join ${raw}`) : "";
  const live = twilioConfigured() && Boolean(from && join);
  if (!live) return Response.json({ live: false }, { headers: { "cache-control": "public, max-age=60" } });
  const digits = from.replace(/\D/g, "");
  const link = `https://wa.me/${digits}?text=${encodeURIComponent(join)}`;
  const qr = await QRCode.toString(link, { type: "svg", margin: 1, color: { dark: "#0b1215", light: "#ffffff" } });
  const pretty = digits.startsWith("1") && digits.length === 11 ? `+1 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}` : `+${digits}`;
  return Response.json({ live, number: pretty, join, link, qr }, { headers: { "cache-control": "public, max-age=60" } });
}
