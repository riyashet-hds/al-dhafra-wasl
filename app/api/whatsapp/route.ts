import { NextRequest, after } from "next/server";
import twilio from "twilio";
import { chat } from "@/lib/agent";
import { handleProducerReply } from "@/lib/orders";
import { store } from "@/lib/store";
import { normalizePhone, sendWhatsApp } from "@/lib/whatsapp";

export const maxDuration = 60;

const twiml = (msg?: string) => {
  const r = new twilio.twiml.MessagingResponse();
  if (msg) r.message(msg);
  return new Response(r.toString(), { headers: { "content-type": "text/xml" } });
};

export async function POST(req: NextRequest) {
  const raw = await req.text();
  const params = Object.fromEntries(new URLSearchParams(raw));

  // 1. Validate Twilio's signature against the public URL Twilio called.
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return new Response("Twilio not configured", { status: 503 });
  const base = process.env.PUBLIC_BASE_URL?.replace(/\/$/, "") ?? `https://${req.headers.get("x-forwarded-host") ?? req.headers.get("host")}`;
  const url = base + req.nextUrl.pathname + req.nextUrl.search;
  const sig = req.headers.get("x-twilio-signature") ?? "";
  if (!twilio.validateRequest(token, sig, url, params)) {
    console.warn("[whatsapp] bad signature for", url);
    return new Response("Invalid signature", { status: 403 });
  }

  // 2. Ignore duplicate deliveries (Twilio retries on timeouts).
  const messageSid = params.MessageSid;
  if (!messageSid) return twiml();
  const fresh = await store().insertIfAbsent("processed_messages", messageSid, { at: new Date().toISOString() });
  if (!fresh) return twiml();

  const from = normalizePhone(params.From ?? "");
  const body = (params.Body ?? "").trim();
  if (!from) return twiml();

  // 3. Producer replying 1/2 to an allocation.
  const producerAck = await handleProducerReply(from, body);
  if (producerAck) return twiml(producerAck);

  // 4. Buyer: run the agent after responding, so Twilio's 15 s timeout never fires.
  after(async () => {
    let reply: string;
    try {
      reply = body ? await chat(`wa:${from}`, "whatsapp", body) : "I can only read text messages for now. / أستطيع قراءة الرسائل النصية فقط حالياً.";
    } catch (e) {
      console.error("[whatsapp] agent error", e);
      reply = "Sorry, something went wrong. Please try again. / عذراً، حدث خطأ. حاول مرة أخرى.";
    }
    await sendWhatsApp(from, reply);
  });
  return twiml();
}
