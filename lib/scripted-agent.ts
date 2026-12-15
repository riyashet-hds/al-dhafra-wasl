// Demo-mode assistant used when no GEMINI_API_KEY is set: a fixed script that collects the same
// five details, then calls the same create_quote / confirm_order functions as the AI agent.
import { confirmOrder, createQuote, todayUae } from "./orders";
import { checkDeliveryDate, TIERS, TierId } from "./rules";

export interface ScriptState {
  qty?: number;
  tier?: TierId;
  budget?: number;
  deliverBy?: string;
  city?: string;
  company?: string;
  quoteId?: string;
}

type Lang = "ar" | "en";
const isArabic = (t: string) => /[؀-ۿ]/.test(t);
const toWestern = (t: string) => t.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));

const MONTHS: [RegExp, number][] = [
  [/\b(jan(uary)?)\b|يناير|كانون الثاني/i, 1], [/\b(feb(ruary)?)\b|فبراير|شباط/i, 2], [/\b(mar(ch)?)\b|مارس|آذار/i, 3],
  [/\b(apr(il)?)\b|أبريل|ابريل|نيسان/i, 4], [/\bmay\b|مايو|أيار/i, 5], [/\b(jun(e)?)\b|يونيو|حزيران/i, 6],
  [/\b(jul(y)?)\b|يوليو|تموز/i, 7], [/\b(aug(ust)?)\b|أغسطس|اغسطس|آب/i, 8], [/\b(sep(t(ember)?)?)\b|سبتمبر|أيلول/i, 9],
  [/\b(oct(ober)?)\b|أكتوبر|اكتوبر|تشرين الأول/i, 10], [/\b(nov(ember)?)\b|نوفمبر|تشرين الثاني/i, 11], [/\b(dec(ember)?)\b|ديسمبر|كانون الأول/i, 12],
];
const CITIES: [RegExp, string][] = [
  [/abu ?dhabi|أبوظبي|أبو ظبي|ابوظبي/i, "Abu Dhabi"], [/dubai|دبي/i, "Dubai"], [/sharjah|الشارقة/i, "Sharjah"],
  [/al ?ain|العين/i, "Al Ain"], [/ajman|عجمان/i, "Ajman"], [/ras al ?khaimah|\brak\b|رأس الخيمة/i, "Ras Al Khaimah"],
  [/fujairah|الفجيرة/i, "Fujairah"], [/umm al ?quwain|أم القيوين/i, "Umm Al Quwain"], [/madinat zayed|مدينة زايد/i, "Madinat Zayed"],
  [/ruwais|الرويس/i, "Ruwais"], [/liwa|ليوا/i, "Liwa"],
];

const pad = (n: number) => String(n).padStart(2, "0");
function addDays(iso: string, days: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function parseDate(raw: string, today: string): string | undefined {
  const t = toWestern(raw);
  let m = t.match(/\b(20\d\d)-(\d{1,2})-(\d{1,2})\b/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = t.match(/\b(?:in|after)\s+(\d{1,3})\s+days?\b|بعد\s+(\d{1,3})\s+(?:يوم|أيام|ايام)/i);
  if (m) return addDays(today, Number(m[1] ?? m[2]));
  if (/بعد (ثلاثة|ثلاث) أيام/.test(t)) return addDays(today, 3);
  if (/بعد أسبوع|بعد اسبوع|in a week/i.test(t)) return addDays(today, 7);
  let day: number | undefined, month: number | undefined, year: number | undefined;
  m = t.match(/\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?\b/);
  if (m) { day = +m[1]; month = +m[2]; year = m[3] ? +m[3] : undefined; }
  else {
    const mon = MONTHS.find(([re]) => re.test(t));
    const d = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
    if (mon && d) { month = mon[1]; day = +d[1]; const y = t.match(/\b(20\d\d)\b/); year = y ? +y[1] : undefined; }
  }
  if (!day || !month || month > 12 || day > 31) return undefined;
  if (year && year < 100) year += 2000;
  const thisYear = +today.slice(0, 4);
  let iso = `${year ?? thisYear}-${pad(month)}-${pad(day)}`;
  if (!year && iso < today) iso = `${thisYear + 1}-${pad(month)}-${pad(day)}`;
  return iso;
}

function parseTier(t: string): TierId | undefined {
  if (/essential|basic|أساسي|اساسي/i.test(t)) return "essential";
  if (/signature|مميز|مميزة/i.test(t)) return "signature";
  if (/heritage|تراثي|تراثية/i.test(t)) return "heritage";
}

const YES = /^(yes|y|ok|okay|confirm|confirmed|sure|go ahead|نعم|أكد|اكد|موافق|تمام|أوافق|اوافق|أكد الطلب|اكد الطلب|نعم أكد الطلب)\b|^(yes|نعم)/i;
const NO = /^(no|n|cancel|change|لا|إلغاء|الغاء|تغيير)\b/i;

const QUESTIONS: Record<keyof Omit<ScriptState, "quoteId" | "budget">, Record<Lang, string>> = {
  qty: { en: "How many gift boxes do you need?", ar: "كم علبة هدايا تحتاجون؟" },
  tier: {
    en: `Which tier would you like, or what is your budget per box in AED?\n- Essential: ${TIERS.essential.contentsEn}\n- Signature: ${TIERS.signature.contentsEn}\n- Heritage: ${TIERS.heritage.contentsEn}`,
    ar: `أي فئة تفضلون، أو ما ميزانيتكم للعلبة بالدرهم؟\n- أساسي: ${TIERS.essential.contentsAr}\n- مميز: ${TIERS.signature.contentsAr}\n- تراثي: ${TIERS.heritage.contentsAr}`,
  },
  deliverBy: { en: "What date do you need them delivered by?", ar: "ما تاريخ التسليم المطلوب؟" },
  city: { en: "Which city should we deliver to?", ar: "إلى أي مدينة نوصل الطلب؟" },
  company: { en: "What is your company's name?", ar: "ما اسم شركتكم؟" },
};

const nextMissing = (s: ScriptState) =>
  s.qty == null ? "qty" : s.tier == null && s.budget == null ? "tier" : !s.deliverBy ? "deliverBy" : !s.city ? "city" : !s.company ? "company" : null;

const money = (n: number) => n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatQuote(q: Record<string, any>, lang: Lang) {
  const disc = q.discountPct > 0;
  if (lang === "ar") {
    return [
      `عرض السعر ${q.quote_id} لشركة ${q.company}:`,
      `- الفئة: ${q.tier_ar} (${q.box_contents_ar})`,
      `- الكمية: ${q.qty} علبة × ${money(q.unitPriceAed)} درهم`,
      disc ? `- خصم ${q.discountPct}%: -${money(q.discountAed)} درهم (${money(q.unitPriceAfterDiscountAed)} درهم للعلبة)` : null,
      `- ضريبة القيمة المضافة 5%: ${money(q.vatAed)} درهم`,
      `- الإجمالي: ${money(q.totalAed)} درهم`,
      `- العربون 30%: ${money(q.depositAed)} درهم`,
      `- التسليم: ${q.city} قبل ${q.deliver_by}`,
      ``,
      `ملاحظة: الدفع والفاتورة والعربون محاكاة في هذه التجربة، ولا يُحصّل أي مبلغ.`,
      `هل تؤكدون الطلب؟ (نعم / لا)`,
    ].filter((l) => l !== null).join("\n");
  }
  return [
    `Quote ${q.quote_id} for ${q.company}:`,
    `- Tier: ${q.tier_name} (${q.box_contents})`,
    `- Quantity: ${q.qty} boxes × AED ${money(q.unitPriceAed)}`,
    disc ? `- ${q.discountPct}% discount: -AED ${money(q.discountAed)} (AED ${money(q.unitPriceAfterDiscountAed)} per box)` : null,
    `- VAT 5%: AED ${money(q.vatAed)}`,
    `- Total: AED ${money(q.totalAed)}`,
    `- 30% deposit: AED ${money(q.depositAed)}`,
    `- Delivery: ${q.city} by ${q.deliver_by}`,
    ``,
    `Note: payment, invoice and deposit are simulated in this pilot. No money is collected.`,
    `Shall I confirm the order? (yes / no)`,
  ].filter((l) => l !== null).join("\n");
}

/** One scripted turn. Mutates `s` and returns the reply. */
export async function scriptedTurn(s: ScriptState, rawText: string, conversationId: string, channel: string, today = todayUae()): Promise<string> {
  const lang: Lang = isArabic(rawText) ? "ar" : "en";
  const text = toWestern(rawText.trim());

  if (s.quoteId) {
    if (YES.test(text)) {
      const r = (await confirmOrder(s.quoteId, conversationId, channel, today)) as Record<string, any>;
      if (!r.ok) { s.quoteId = undefined; return lang === "ar" ? `تعذر تأكيد الطلب: ${r.error}` : `Couldn't confirm: ${r.error}`; }
      Object.keys(s).forEach((k) => delete (s as Record<string, unknown>)[k]);
      return lang === "ar"
        ? `تم تأكيد طلبكم. رقم المرجع: ${r.order_ref}\nأبلغنا ${r.producers_notified} من منتجي الظفرة بحصصهم. العربون (${money(r.deposit_aed)} درهم) محاكاة ولا يُحصّل.\nلطلب جديد أرسلوا: طلب جديد`
        : `Order confirmed. Reference: ${r.order_ref}\nWe've sent ${r.producers_notified} Al Dhafra producers their shares. The deposit (AED ${money(r.deposit_aed)}) is simulated; nothing is charged.\nTo start another order, send: new order`;
    }
    if (NO.test(text)) {
      s.quoteId = undefined;
      return lang === "ar"
        ? "لا مشكلة. أرسلوا التفاصيل التي تريدون تغييرها (الكمية، الفئة، التاريخ، المدينة أو الشركة)."
        : "No problem. Send whatever you'd like to change (quantity, tier, date, city or company).";
    }
  }

  const asking = nextMissing(s);
  const changed: string[] = [];
  // Parse anything we can recognise from the message.
  const date = parseDate(text, today);
  const tier = parseTier(text);
  const city = CITIES.find(([re]) => re.test(text))?.[1];
  const budgetM = text.match(/(?:aed|dhs?|درهم|ميزانية|budget)\D{0,12}(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:aed|dhs?|درهم)/i);
  const qtyM = text.match(/(?<![\d-])(\d[\d,]*)\s+(?:[A-Za-z\u0600-\u06FF]+\s+){0,2}?(?:box|boxes|pcs|pieces|علبة|علب|صندوق|صناديق|هدية|هدايا)/i);
  if (date) { s.deliverBy = date; changed.push("date"); }
  if (tier) { s.tier = tier; s.budget = undefined; changed.push("tier"); }
  else if (budgetM) { s.budget = Number(budgetM[1] ?? budgetM[2]); s.tier = undefined; changed.push("budget"); }
  if (qtyM) { s.qty = Number(qtyM[1].replace(/,/g, "")); changed.push("qty"); }
  if (city) { s.city = city; changed.push("city"); }
  // A bare answer to the question we just asked.
  if (asking === "qty" && !qtyM) { const n = text.match(/^\D*(\d[\d,]*)\D*$/); if (n) { s.qty = Number(n[1].replace(/,/g, "")); changed.push("qty"); } }
  if (asking === "tier" && !tier && !budgetM) { const n = text.match(/^\D*(\d+(?:\.\d+)?)\D*$/); if (n) { s.budget = Number(n[1]); changed.push("budget"); } }
  if (asking === "city" && !city && changed.length === 0 && text.length <= 60) { s.city = rawText.trim(); changed.push("city"); }
  if (asking === "company" && changed.length === 0 && text.length <= 100) { s.company = rawText.trim(); changed.push("company"); }
  if (changed.length) s.quoteId = undefined; // details changed: any earlier quote is stale

  if (asking === "deliverBy" && !date && changed.length === 0) {
    return lang === "ar" ? "لم أفهم التاريخ. اكتبوه مثلاً: 10 يناير أو 2027-01-10" : "I didn't catch the date. Please write it like 10 January or 2027-01-10.";
  }
  if (s.deliverBy) {
    const c = checkDeliveryDate(s.deliverBy, today);
    if (!c.ok) {
      const bad = s.deliverBy; s.deliverBy = undefined;
      const earliest = addDays(today, 7);
      return lang === "ar"
        ? `التاريخ ${bad} قريب جداً: نحتاج 7 أيام على الأقل. أقرب تاريخ ممكن ${earliest}. ما التاريخ المناسب؟`
        : `${bad} is too soon: we need at least 7 days. The earliest date is ${earliest}. What date works?`;
    }
  }
  if (s.qty != null && (!Number.isInteger(s.qty) || s.qty < 1)) {
    s.qty = undefined;
    return lang === "ar" ? "الكمية يجب أن تكون عدداً صحيحاً من العلب. كم علبة تحتاجون؟" : "Quantity must be a whole number of boxes. How many do you need?";
  }

  const missing = nextMissing(s);
  if (missing) {
    const ack = changed.length && missing !== asking ? (lang === "ar" ? "تمام. " : "Got it. ") : "";
    if (asking && changed.length === 0 && missing === asking && asking !== "qty") {
      return (lang === "ar" ? "عذراً، لم أفهم. " : "Sorry, I didn't catch that. ") + QUESTIONS[missing][lang];
    }
    return ack + QUESTIONS[missing][lang];
  }

  const q = (await createQuote(
    { qty: s.qty!, tier: s.tier, budget_per_box_aed: s.budget, deliver_by: s.deliverBy!, city: s.city!, company: s.company! },
    conversationId, today,
  )) as Record<string, any>;
  if (!q.ok) {
    if (/budget|tier/i.test(q.error)) s.budget = undefined;
    else if (/boxes available|qty/i.test(q.error)) s.qty = undefined;
    else if (/deliver|date/i.test(q.error)) s.deliverBy = undefined;
    return (lang === "ar" ? "تعذر التسعير: " : "Couldn't price that: ") + q.error + "\n" + QUESTIONS[nextMissing(s) ?? "qty"][lang];
  }
  s.quoteId = q.quote_id;
  return formatQuote(q, lang);
}
