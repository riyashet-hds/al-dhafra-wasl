import { NextRequest, NextResponse } from "next/server";
import { chat } from "@/lib/agent";
import { logMessage } from "@/lib/messaging";


export async function POST(req: NextRequest) {
  const { sessionId, message, demo } = await req.json().catch(() => ({}));
  if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId) || typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  try {
    // The guided demo uses the scripted assistant: same rules and prices, no AI tokens.
    const conversationId = `${demo === true ? "demo" : "web"}:${sessionId}`;
    await logMessage({ conversationId, channel: "web", direction: "in", body: message.trim().slice(0, 2000), role: "buyer" });
    const reply = await chat(conversationId, "web", message, { scripted: demo === true });
    await logMessage({ conversationId, channel: "web", direction: "out", body: reply, role: "buyer" });
    return NextResponse.json({ reply });
  } catch (e) {
    console.error("[chat]", e);
    return NextResponse.json({ error: "Sorry, the assistant is unavailable. Please try again. / المساعد غير متاح حالياً." }, { status: 500 });
  }
}
