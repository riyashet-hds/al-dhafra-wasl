// Messaging adapter: the rest of the app calls send() and receive() and never talks to Twilio directly.
// Today: Twilio WhatsApp (sandbox or a production sender). Without Twilio keys, messages go to the
// simulated phones at /phones. To move to the Meta WhatsApp Cloud API later, add a provider that
// implements MessagingProvider and select it in provider().
//
// Every message in or out is logged: one `conversations` document per conversation and one
// `messages` document per message (collections in the store; see lib/store.ts).
import twilio from "twilio";
import { randomBytes } from "crypto";
import { store } from "./store";

export type Channel = "whatsapp" | "simulated" | "web";
export type Direction = "in" | "out";

export interface InboundMessage {
  /** Provider message id (Twilio MessageSid). Used to ignore duplicate deliveries. */
  id: string;
  /** Sender phone in E.164, e.g. +971501234567. */
  from: string;
  body: string;
}

export type ReceiveResult =
  | { ok: true; messages: InboundMessage[]; ack: () => Response }
  | { ok: false; response: Response };

export interface MessagingProvider {
  name: "twilio" | "simulated";
  /** Send a text. Resolves to the provider's message id, or "not-sent:<reason>". Never throws. */
  send(to: string, body: string): Promise<string>;
  /** Verify and parse an inbound webhook request. */
  receive(req: Request): Promise<ReceiveResult>;
}

export interface LoggedMessage {
  id: string;
  at: string;
  conversationId: string;
  channel: Channel;
  direction: Direction;
  /** The other party's phone for WhatsApp and simulated messages. */
  phone?: string;
  body: string;
  /** Provider id: Twilio MessageSid, "simulated", or "not-sent:<reason>". */
  providerId?: string;
}

export interface ConversationMeta {
  id: string;
  channel: Channel;
  phone?: string;
  role?: "member" | "buyer";
  memberId?: string;
  startedAt?: string;
  lastMessageAt?: string;
  messageCount?: number;
}

export function normalizePhone(p: string): string {
  return p.replace(/^whatsapp:/, "").replace(/[\s-]/g, "");
}

/** Env values with stray spaces or line breaks from copy-paste removed. */
const env = (k: string) => process.env[k]?.trim() || undefined;

export const twilioConfigured = () =>
  Boolean(env("TWILIO_ACCOUNT_SID") && env("TWILIO_AUTH_TOKEN") && env("TWILIO_WHATSAPP_FROM"));

const twiml = () => new Response(new twilio.twiml.MessagingResponse().toString(), { headers: { "content-type": "text/xml" } });

export const twilioProvider: MessagingProvider = {
  name: "twilio",
  async send(to, body) {
    try {
      const client = twilio(env("TWILIO_ACCOUNT_SID")!, env("TWILIO_AUTH_TOKEN")!);
      // WhatsApp caps a message at 1600 characters.
      const msg = await client.messages.create({ from: env("TWILIO_WHATSAPP_FROM")!, to: `whatsapp:${normalizePhone(to)}`, body: body.slice(0, 1590) });
      return msg.sid;
    } catch (e) {
      console.error("[messaging] twilio send failed", e);
      return `not-sent:${(e as Error).message}`;
    }
  },
  async receive(req) {
    const token = env("TWILIO_AUTH_TOKEN");
    if (!token) return { ok: false, response: new Response("WhatsApp is not configured", { status: 503 }) };
    const raw = await req.text();
    const params = Object.fromEntries(new URLSearchParams(raw));
    // Twilio signs the exact public URL it called, so rebuild it from PUBLIC_BASE_URL (Vercel's internal host differs).
    const u = new URL(req.url);
    const base = process.env.PUBLIC_BASE_URL?.replace(/\/$/, "") ?? `https://${req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? u.host}`;
    const url = base + u.pathname + u.search;
    if (!twilio.validateRequest(token, req.headers.get("x-twilio-signature") ?? "", url, params)) {
      console.warn("[messaging] bad Twilio signature for", url);
      return { ok: false, response: new Response("Invalid signature", { status: 403 }) };
    }
    const from = normalizePhone(params.From ?? "");
    const messages = params.MessageSid && from ? [{ id: params.MessageSid, from, body: (params.Body ?? "").trim() }] : [];
    return { ok: true, messages, ack: twiml };
  },
};

/** No WhatsApp keys: outgoing messages only appear on the simulated phones at /phones (via the log). */
export const simulatedProvider: MessagingProvider = {
  name: "simulated",
  async send() { return "simulated"; },
  async receive() { return { ok: false, response: new Response("WhatsApp is not configured", { status: 503 }) }; },
};

export function provider(): MessagingProvider {
  // Add `if (process.env.MESSAGING_PROVIDER === "meta") return metaProvider;` when moving to the Meta Cloud API.
  return twilioConfigured() ? twilioProvider : simulatedProvider;
}

/** Time-ordered id, so messages logged in the same millisecond keep their order. */
const msgId = () => Date.now().toString(36).padStart(9, "0") + "-" + randomBytes(4).toString("hex");

/** Append a message to the log and update its conversation. */
export async function logMessage(m: Omit<LoggedMessage, "id" | "at"> & { role?: ConversationMeta["role"]; memberId?: string }) {
  const s = store();
  const at = new Date().toISOString();
  const { role, memberId, ...rest } = m;
  const msg: LoggedMessage = { id: msgId(), at, ...rest };
  try {
    await s.put("messages", msg.id, msg);
    // The agent keeps its own state in the same conversation document; merge, never replace.
    const conv = (await s.get<ConversationMeta & Record<string, unknown>>("conversations", m.conversationId)) ?? { id: m.conversationId, channel: m.channel, startedAt: at };
    await s.put("conversations", m.conversationId, {
      ...conv, channel: conv.channel ?? m.channel, ...(m.phone ? { phone: m.phone } : {}),
      ...(role ? { role } : {}), ...(memberId ? { memberId } : {}),
      startedAt: conv.startedAt ?? at, lastMessageAt: at, messageCount: (conv.messageCount ?? 0) + 1,
    });
  } catch (e) {
    console.error("[messaging] log failed", e); // logging must never break a conversation
  }
  return msg;
}

/** Conversation id for a phone, shared by WhatsApp and the simulated phones. */
export const phoneConversationId = (phone: string) => `wa:${normalizePhone(phone)}`;

/** Send a WhatsApp message to a phone (or to /phones when Twilio is not set up) and log it. */
export async function send(to: string, body: string, meta: { role?: ConversationMeta["role"]; memberId?: string } = {}): Promise<string> {
  if (!to) return "not-sent:no-phone";
  const p = provider();
  const providerId = await p.send(to, body);
  await logMessage({
    conversationId: phoneConversationId(to), channel: p.name === "twilio" ? "whatsapp" : "simulated",
    direction: "out", phone: normalizePhone(to), body, providerId, ...meta,
  });
  return providerId;
}

/** Verify and parse an inbound webhook. /api/whatsapp is Twilio's webhook; a Meta provider would get its own route. */
export function receive(req: Request): Promise<ReceiveResult> {
  return twilioProvider.receive(req);
}

/** The latest messages of one conversation, oldest first. */
export function recentMessages(conversationId: string, limit = 30) {
  return store().findRecent<LoggedMessage>("messages", "conversationId", conversationId, limit);
}
