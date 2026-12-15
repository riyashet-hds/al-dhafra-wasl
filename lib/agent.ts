// Hadaya Liwa ordering agent: one Gemini conversation per buyer (web session or WhatsApp number).
// Manual function-calling loop so we can cap tool calls per turn and keep prices tool-sourced.
import { GoogleGenAI, FunctionCallingConfigMode, type Content, type FunctionCall, type FunctionDeclaration, type Part } from "@google/genai";
import { store } from "./store";
import { confirmOrder, createQuote, QuoteInput, todayUae } from "./orders";
import { TIERS } from "./rules";
import { scriptedTurn, ScriptState } from "./scripted-agent";

export const aiMode = () => (process.env.GEMINI_API_KEY ? "gemini" : "scripted-demo");

export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const MAX_TOOL_CALLS_PER_TURN = 6;

const functionDeclarations: FunctionDeclaration[] = [
  {
    name: "create_quote",
    description:
      "Price a corporate gift-box order from the Hadaya Liwa cooperative and save it as a quote. " +
      "Call only once you have quantity, tier or per-box budget, delivery date, city and company. " +
      "Returns every price figure (unit price, discount, VAT, total, deposit) or an error to explain to the buyer.",
    parametersJsonSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        qty: { type: "integer", description: "Number of gift boxes" },
        tier: { type: "string", enum: ["essential", "signature", "heritage", "unknown"], description: "Box tier, or 'unknown' if the buyer gave a budget instead" },
        budget_per_box_aed: { type: "number", description: "Buyer's per-box budget in AED, or 0 if they chose a tier" },
        deliver_by: { type: "string", description: "Delivery date, YYYY-MM-DD" },
        city: { type: "string", description: "Delivery city in the UAE" },
        company: { type: "string", description: "Buyer's company name" },
      },
      required: ["qty", "tier", "budget_per_box_aed", "deliver_by", "city", "company"],
    },
  },
  {
    name: "confirm_order",
    description:
      "Confirm a quote as an order after the buyer has explicitly said yes to that quote's total. " +
      "Splits the boxes across cooperative members and messages each producer their share.",
    parametersJsonSchema: {
      type: "object",
      additionalProperties: false,
      properties: { quote_id: { type: "string", description: "quote_id returned by create_quote" } },
      required: ["quote_id"],
    },
  },
];

function addDays(isoDate: string, days: number) {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function systemPrompt(today: string) {
  const tiers = Object.values(TIERS).map((t) => `- ${t.nameEn} / ${t.nameAr}: ${t.contentsEn}`).join("\n");
  return `You are the ordering assistant for Hadaya Liwa (هدايا ليوا), a cooperative of Al Dhafra producers (date farmers, Sadu weavers, bakhoor and honey makers) who jointly fill corporate gift orders for Ramadan, Eid and National Day. You talk with company buyers on WhatsApp or web chat.

Today is ${today} (UAE). Delivery must be at least 7 days away: the earliest deliver-by date is ${addDays(today, 7)}. If the buyer asks for an earlier date, say so straight away and ask for a later one.

Your job: take the buyer from first message to a confirmed order.
1. Collect these five details, asking for ONE at a time, in this order unless the buyer already gave some: number of boxes; tier or per-box budget; deliver-by date; delivery city; company name. Don't re-ask for anything already given. Turn relative dates ("next Thursday", "before Eid") into a YYYY-MM-DD date and say which date you used.
2. When you have all five, call create_quote. Present the result briefly: tier and contents, quantity, unit price, any discount, VAT, total, 30% deposit. Ask the buyer to confirm.
3. Only after the buyer clearly confirms that quote, call confirm_order with its quote_id, then give them the order reference.

Box tiers (contents only; prices come from create_quote):
${tiers}

Rules:
- Never state, estimate or calculate a price, discount, VAT, total, deposit or availability yourself. Every number you give must come from a tool result in this conversation. If asked about prices before you have a quote, say you'll price it once you have the details.
- If a tool returns an error, explain it plainly and ask for what's needed to fix it (for example a later delivery date).
- Payment, VAT invoicing and the deposit are simulated in this pilot; say so when you present a quote or confirm an order. Never ask for card or bank details.
- Reply in the language of the buyer's latest message: Arabic (Gulf-friendly Modern Standard Arabic) or English. In Arabic, address the buyer in the polite plural (تفضلون، ترغبون), never with gendered singular forms, since you don't know who is writing.
- When presenting a quote, unitPriceAed is the price BEFORE the discount; if there is a discount, give unitPriceAfterDiscountAed as the discounted price.
- Keep replies short and plain: this is a phone chat. No markdown: no headings, tables or **double asterisks**. Short lines and "- " bullets are fine.
- Stay on gift orders. For anything else, say briefly what you can help with.`;
}

interface Conversation {
  id: string;
  channel: "web" | "whatsapp";
  contents: Content[];
  script?: ScriptState;
  updatedAt: string;
}

let _ai: GoogleGenAI | null = null;
const ai = () => (_ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, apiVersion: "v1beta", httpOptions: { timeout: 25_000, retryOptions: { attempts: 3, initialDelay: 1, maxDelay: 4 } } }));

async function runTool(call: FunctionCall, conv: Conversation): Promise<Record<string, unknown>> {
  try {
    const i = (call.args ?? {}) as Record<string, unknown>;
    if (call.name === "create_quote") {
      const input: QuoteInput = {
        qty: Number(i.qty),
        tier: i.tier && i.tier !== "unknown" ? (i.tier as QuoteInput["tier"]) : undefined,
        budget_per_box_aed: Number(i.budget_per_box_aed) > 0 ? Number(i.budget_per_box_aed) : undefined,
        deliver_by: String(i.deliver_by ?? ""),
        city: String(i.city ?? ""),
        company: String(i.company ?? ""),
      };
      return await createQuote(input, conv.id);
    }
    if (call.name === "confirm_order") {
      return await confirmOrder(String(i.quote_id ?? ""), conv.id, conv.channel);
    }
    return { ok: false, error: `Unknown tool ${call.name}` };
  } catch (e) {
    console.error("[agent] tool error", e);
    return { ok: false, error: "Internal error running the tool. Apologise and ask the buyer to try again." };
  }
}

const RESET_WORDS = new Set(["reset", "restart", "new order", "طلب جديد", "ابدأ من جديد"]);
const FALLBACK = "Sorry, something went wrong on our side. Please send your last message again.\nعذراً، حدث خطأ. أرسل رسالتك مرة أخرى من فضلك.";

/** Handle one buyer message and return the reply text. */
export async function chat(conversationId: string, channel: "web" | "whatsapp", userText: string): Promise<string> {
  const s = store();
  const text = userText.trim().slice(0, 2000);
  let conv = (await s.get<Conversation>("conversations", conversationId)) ?? {
    id: conversationId, channel, contents: [], updatedAt: new Date().toISOString(),
  };
  conv.contents ??= [];
  if (RESET_WORDS.has(text.toLowerCase())) {
    conv = { ...conv, contents: [], script: {} };
    await s.put("conversations", conversationId, conv);
    return "Started a new order. How many gift boxes do you need?\nبدأنا طلباً جديداً. كم علبة هدايا تحتاج؟";
  }

  // Demo mode: no AI key configured, so use the fixed script with the same pricing functions.
  if (!process.env.GEMINI_API_KEY) {
    conv.script ??= {};
    const r = await scriptedTurn(conv.script, text, conversationId, channel);
    conv.updatedAt = new Date().toISOString();
    await s.put("conversations", conversationId, conv);
    return r;
  }

  const contents = conv.contents;
  contents.push({ role: "user", parts: [{ text: text || "(empty message)" }] });
  // Small models drift between languages, so state the reply language explicitly for this turn.
  const isArabic = /[\u0600-\u06FF]/.test(text);
  const systemInstruction =
    systemPrompt(todayUae()) +
    `\n\nThe buyer's latest message is in ${isArabic ? "Arabic" : "English"}. Write your whole reply in ${isArabic ? "Arabic" : "English"}.`;
  let toolCalls = 0;
  let reply = "";

  for (let round = 0; round < MAX_TOOL_CALLS_PER_TURN + 2; round++) {
    const limitHit = toolCalls >= MAX_TOOL_CALLS_PER_TURN;
    const response = await ai().models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations }],
        toolConfig: { functionCallingConfig: { mode: limitHit ? FunctionCallingConfigMode.NONE : FunctionCallingConfigMode.AUTO } },
      },
    });
    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts?.length) {
      console.warn("[agent] empty candidate", candidate?.finishReason, response.promptFeedback);
      break;
    }
    // Keep the model's turn exactly as returned (it carries thought signatures Gemini needs back).
    contents.push({ role: "model", parts: candidate.content.parts });

    const calls = candidate.content.parts.filter((p): p is Part & { functionCall: FunctionCall } => Boolean(p.functionCall)).map((p) => p.functionCall);
    reply = candidate.content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("").trim();
    if (calls.length === 0) break;

    const results: Part[] = [];
    for (const call of calls) {
      let response: Record<string, unknown>;
      if (toolCalls >= MAX_TOOL_CALLS_PER_TURN) {
        response = { ok: false, error: "Tool call limit for this turn reached. Reply to the buyer now." };
      } else {
        toolCalls++;
        response = await runTool(call, conv);
      }
      results.push({ functionResponse: { id: call.id, name: call.name, response } });
    }
    contents.push({ role: "user", parts: results });
  }

  if (!reply) reply = FALLBACK;
  conv.updatedAt = new Date().toISOString();
  await s.put("conversations", conversationId, conv);
  return reply;
}
