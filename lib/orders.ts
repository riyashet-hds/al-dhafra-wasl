// Quotes, orders and producer allocations. The agent's tools call into here.
import { randomUUID } from "crypto";
import { store } from "./store";
import { allocate, checkDeliveryDate, memberShareAed, price, Pricing, TIERS, TierId, tierForBudget } from "./rules";
import { Member, seedMembersWithEnvPhones } from "./seed";
import { normalizePhone, sendWhatsApp } from "./whatsapp";

export interface QuoteInput {
  qty: number;
  tier?: TierId;
  budget_per_box_aed?: number;
  deliver_by: string;
  city: string;
  company: string;
}

export interface Quote {
  id: string;
  createdAt: string;
  conversationId: string;
  company: string;
  city: string;
  deliverBy: string;
  pricing: Pricing;
  status: "open" | "confirmed";
  orderId?: string;
}

export type AllocationStatus = "pending" | "accepted" | "declined";

export interface AllocationRow {
  id: string;
  orderId: string;
  orderRef: string;
  memberId: string;
  memberName: string;
  phone: string;
  boxes: number;
  shareAed: number;
  status: AllocationStatus;
  notified: string; // Twilio SID or "not-sent:<reason>"
  createdAt: string;
  respondedAt?: string;
}

export interface Order {
  id: string;
  ref: string;
  quoteId: string;
  createdAt: string;
  channel: string;
  conversationId: string;
  company: string;
  city: string;
  deliverBy: string;
  pricing: Pricing;
  allocationIds: string[];
}

export const todayUae = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export async function getMembers(): Promise<Member[]> {
  const s = store();
  let members = await s.list<Member>("members");
  if (members.length === 0) {
    for (const m of seedMembersWithEnvPhones()) await s.insertIfAbsent("members", m.id, m);
    members = await s.list<Member>("members");
  }
  return members.sort((a, b) => a.id.localeCompare(b.id));
}

export async function updateMember(id: string, patch: Partial<Pick<Member, "phone" | "stockBoxes" | "seasonEarningsAed">>) {
  const s = store();
  const m = await s.get<Member>("members", id);
  if (!m) throw new Error("No such member");
  const next = { ...m, ...patch };
  if (patch.phone !== undefined) next.phone = normalizePhone(patch.phone);
  await s.put("members", id, next);
  return next;
}

type ToolResult = { ok: true; [k: string]: unknown } | { ok: false; error: string };

export async function createQuote(input: QuoteInput, conversationId: string, today = todayUae()): Promise<ToolResult> {
  const qty = Number(input.qty);
  if (!Number.isInteger(qty) || qty < 1) return { ok: false, error: "qty must be a whole number of boxes, at least 1" };
  let tier = input.tier;
  if (!tier && input.budget_per_box_aed != null) {
    tier = tierForBudget(Number(input.budget_per_box_aed)) ?? undefined;
    if (!tier) return { ok: false, error: `No tier fits a budget of AED ${input.budget_per_box_aed} per box. Cheapest is Essential at AED 60.` };
  }
  if (!tier || !TIERS[tier]) return { ok: false, error: "Need a tier (essential, signature, heritage) or a per-box budget" };
  if (!input.deliver_by) return { ok: false, error: "Need deliver_by as YYYY-MM-DD" };
  let dateCheck;
  try { dateCheck = checkDeliveryDate(input.deliver_by, today); } catch { return { ok: false, error: "deliver_by must be YYYY-MM-DD" }; }
  if (!dateCheck.ok) return { ok: false, error: `${dateCheck.reason} Today is ${today}. Earliest possible date is 7 days from today.` };
  if (!input.city?.trim() || !input.company?.trim()) return { ok: false, error: "Need city and company name" };

  const members = await getMembers();
  const stock = members.reduce((s, m) => s + m.stockBoxes, 0);
  if (qty > stock) return { ok: false, error: `The cooperative has ${stock} boxes available right now; ${qty} requested.` };

  const pricing = price(qty, tier);
  const quote: Quote = {
    id: "Q-" + randomUUID().slice(0, 8).toUpperCase(),
    createdAt: new Date().toISOString(),
    conversationId,
    company: input.company.trim(),
    city: input.city.trim(),
    deliverBy: input.deliver_by,
    pricing,
    status: "open",
  };
  await store().put("quotes", quote.id, quote);
  return {
    ok: true,
    quote_id: quote.id,
    tier_name: TIERS[tier].nameEn,
    tier_ar: TIERS[tier].nameAr,
    box_contents: TIERS[tier].contentsEn,
    box_contents_ar: TIERS[tier].contentsAr,
    ...pricing,
    unitPriceAfterDiscountAed: Math.round(pricing.unitPriceAed * (100 - pricing.discountPct)) / 100,
    deliver_by: quote.deliverBy,
    city: quote.city,
    company: quote.company,
    note: "Payment, VAT invoice and deposit are SIMULATED in this pilot. No money is collected.",
  };
}

export async function confirmOrder(quoteId: string, conversationId: string, channel: string, today = todayUae()): Promise<ToolResult> {
  const s = store();
  const quote = await s.get<Quote>("quotes", quoteId);
  if (!quote) return { ok: false, error: `No quote ${quoteId}. Create a quote first.` };
  if (quote.conversationId !== conversationId) return { ok: false, error: "That quote belongs to another conversation." };
  if (quote.status === "confirmed") {
    const order = await s.get<Order>("orders", quote.orderId!);
    return { ok: true, already_confirmed: true, order_ref: order?.ref };
  }
  const dateCheck = checkDeliveryDate(quote.deliverBy, today);
  if (!dateCheck.ok) return { ok: false, error: dateCheck.reason + " Please create a new quote with a later date." };

  const members = await getMembers();
  let split;
  try { split = allocate(quote.pricing.qty, members); } catch (e) { return { ok: false, error: (e as Error).message }; }

  const orderId = randomUUID();
  const ref = "HL-" + Math.floor(1000 + Math.random() * 9000);
  const t = TIERS[quote.pricing.tier];
  const allocations: AllocationRow[] = [];
  for (const a of split) {
    const m = members.find((x) => x.id === a.memberId)!;
    const row: AllocationRow = {
      id: randomUUID(), orderId, orderRef: ref, memberId: m.id, memberName: m.nameEn, phone: m.phone,
      boxes: a.boxes, shareAed: memberShareAed(a.boxes, quote.pricing), status: "pending", notified: "",
      createdAt: new Date().toISOString(),
    };
    const body =
      `هدايا ليوا – طلب ${ref}\n` +
      `${m.nameAr}، حصتك: ${a.boxes} علبة (${t.nameAr}) بقيمة ${row.shareAed.toLocaleString("en")} درهم.\n` +
      `التسليم قبل ${quote.deliverBy} – ${quote.city}.\n` +
      `رد بـ 1 للقبول أو 2 للاعتذار.\n\n` +
      `Hadaya Liwa – order ${ref}\n` +
      `${m.nameEn}, your share: ${a.boxes} ${t.nameEn} boxes, AED ${row.shareAed.toLocaleString("en")}.\n` +
      `Deliver by ${quote.deliverBy}, ${quote.city}.\n` +
      `Reply 1 to accept or 2 to decline.`;
    row.notified = await sendWhatsApp(m.phone, body);
    await s.put("allocations", row.id, row);
    await s.put("members", m.id, { ...m, stockBoxes: m.stockBoxes - a.boxes });
    allocations.push(row);
  }
  const order: Order = {
    id: orderId, ref, quoteId, createdAt: new Date().toISOString(), channel, conversationId,
    company: quote.company, city: quote.city, deliverBy: quote.deliverBy, pricing: quote.pricing,
    allocationIds: allocations.map((a) => a.id),
  };
  await s.put("orders", orderId, order);
  await s.put("quotes", quoteId, { ...quote, status: "confirmed", orderId });
  return {
    ok: true,
    order_ref: ref,
    total_aed: quote.pricing.totalAed,
    deposit_aed: quote.pricing.depositAed,
    producers_notified: allocations.length,
    note: "Deposit payment is SIMULATED: no payment link is real and no money is collected.",
  };
}

/** If `phone` belongs to a member with a pending allocation and `text` is 1 or 2, record it. */
export async function handleProducerReply(phone: string, text: string, orderRef?: string): Promise<string | null> {
  const choice = text.trim().replace("١", "1").replace("٢", "2");
  if (choice !== "1" && choice !== "2") return null;
  const p = normalizePhone(phone);
  const pending = (await store().list<AllocationRow>("allocations"))
    .filter((a) => normalizePhone(a.phone) === p && a.status === "pending" && (!orderRef || a.orderRef === orderRef));
  if (pending.length === 0) return null;
  const a = pending[0]; // oldest first
  await setAllocationStatus(a.id, choice === "1" ? "accepted" : "declined");
  const more = pending.length - 1;
  const tail = more > 0 ? `\n(${more} more pending / ${more} طلبات أخرى بانتظار ردك)` : "";
  return choice === "1"
    ? `شكراً! تم تسجيل قبولك لـ ${a.boxes} علبة (طلب ${a.orderRef}).\nThanks! You accepted ${a.boxes} boxes for order ${a.orderRef}.${tail}`
    : `تم تسجيل اعتذارك عن طلب ${a.orderRef}. سيتواصل معك الفريق.\nNoted: you declined order ${a.orderRef}. The team will follow up.${tail}`;
}

export async function setAllocationStatus(id: string, status: AllocationStatus) {
  const s = store();
  const a = await s.get<AllocationRow>("allocations", id);
  if (!a) throw new Error("No such allocation");
  await s.put("allocations", id, { ...a, status, respondedAt: new Date().toISOString() });
}

/** Demo reset: remove orders, quotes, shares, chats and simulated messages, and restore member stock.
 *  Member phone numbers set in /admin and the tester log are kept. */
export async function resetDemoData() {
  const s = store();
  const phones = new Map((await s.list<Member>("members")).map((m) => [m.id, m.phone]));
  for (const c of ["orders", "quotes", "allocations", "conversations", "outbox", "processed_messages", "members"]) await s.clear(c);
  for (const m of seedMembersWithEnvPhones()) await s.put("members", m.id, { ...m, phone: phones.get(m.id) || m.phone });
}

/** Demo walkthrough: put member stock back to the seed values so every run splits the same way. */
export async function restockMembers() {
  const s = store();
  const current = await getMembers();
  for (const seed of seedMembersWithEnvPhones()) {
    const m = current.find((x) => x.id === seed.id);
    await s.put("members", seed.id, { ...(m ?? seed), stockBoxes: seed.stockBoxes });
  }
}

/** Public, read-only view of one order's shares for the demo walkthrough (dummy data only). */
export async function orderStatus(ref: string) {
  const s = store();
  const order = (await s.list<Order>("orders")).find((o) => o.ref === ref);
  if (!order) return null;
  const allocs = (await s.list<AllocationRow>("allocations")).filter((a) => a.orderId === order.id);
  return {
    ref: order.ref, company: order.company, city: order.city, deliverBy: order.deliverBy, pricing: order.pricing,
    shares: allocs.map((a) => ({ memberId: a.memberId, memberName: a.memberName, boxes: a.boxes, shareAed: a.shareAed, status: a.status })),
  };
}
