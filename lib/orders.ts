// Quotes, orders and producer allocations. The agent's tools call into here.
import { randomUUID } from "crypto";
import { store } from "./store";
import { allocate, checkDeliveryDate, memberShareAed, price, Pricing, TIERS, TierId, tierForBudget } from "./rules";
import { Member, seedMembersWithEnvPhones, unitOf } from "./seed";
import { normalizePhone, send } from "./messaging";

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
  /** Boxes first proposed to this family, when they pledged fewer (or took extra). */
  offeredBoxes?: number;
  /** True for boxes a family took from open demand after someone else fell short. */
  extra?: boolean;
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
  /** Boxes no family has taken yet (declines and partial pledges), offered to the rest as open demand. */
  openBoxes?: number;
  /** Simulated deposit payment. */
  depositPaidAt?: string;
  depositMethod?: string;
}

/** Where buyers pay the (simulated) deposit. */
export const paymentLink = (ref: string) =>
  `${(process.env.PUBLIC_BASE_URL || "https://hadaya-liwa.vercel.app").replace(/\/$/, "")}/pay/${ref}`;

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
  const allocations: AllocationRow[] = [];
  for (const a of split) {
    const m = members.find((x) => x.id === a.memberId)!;
    const row: AllocationRow = {
      id: randomUUID(), orderId, orderRef: ref, memberId: m.id, memberName: m.nameEn, phone: m.phone,
      boxes: a.boxes, shareAed: memberShareAed(a.boxes, quote.pricing), status: "pending", notified: "",
      createdAt: new Date().toISOString(),
    };
    const u = unitOf(m);
    const aed = row.shareAed.toLocaleString("en", { minimumFractionDigits: 2 });
    const body =
      `هدايا ليوا – طلب ${ref}: ${a.boxes} × ${u.ar}، تكسب ${aed} درهم.\n` +
      `التسليم قبل ${quote.deliverBy} – ${quote.city}. رد بـ 1 للقبول أو 2 للاعتذار (أو أرسل عدد العلب التي تستطيع تجهيزها).\n\n` +
      `Hadaya Liwa – Order ${ref}: ${a.boxes} x ${u.en}, you earn AED ${aed}.\n` +
      `Deliver by ${quote.deliverBy}, ${quote.city}. Reply 1 to accept, 2 to decline (or send how many you can make, e.g. 80).`;
    row.notified = await send(m.phone, body, { role: "member", memberId: m.id });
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
    payment_link: paymentLink(ref),
    note: "Give the buyer payment_link to pay the 30% deposit. It is a demo checkout in this pilot: no money moves.",
  };
}

const toWesternDigits = (t: string) => t.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/**
 * A family's WhatsApp reply. On a pending share: 1 = accept it all, 2 = decline, a number = pledge that many boxes.
 * With no pending share, a number takes boxes from an order's open demand.
 * Boxes not taken (declines, smaller pledges) go back to the family's stock and out to the others as open demand.
 * Returns the reply to send back, or null if the message isn't a producer reply.
 */
export async function handleProducerReply(phone: string, text: string, orderRef?: string): Promise<string | null> {
  const t = toWesternDigits(text.trim());
  if (!/^\d{1,4}$/.test(t)) return null;
  const n = Number(t);
  const s = store();
  const p = normalizePhone(phone);
  const all = await s.list<AllocationRow>("allocations");
  const pending = all.filter((a) => normalizePhone(a.phone) === p && a.status === "pending" && (!orderRef || a.orderRef === orderRef));

  if (pending.length > 0) {
    const a = pending[0]; // oldest first
    const more = pending.length - 1;
    const tail = more > 0 ? `\n(${more} more pending / ${more} طلبات أخرى بانتظار ردك)` : "";
    const now = new Date().toISOString();
    if (n === 2 || n === 0) {
      await s.put("allocations", a.id, { ...a, status: "declined", respondedAt: now });
      await returnStock(a.memberId, a.boxes);
      await openDemand(a.orderId, a.boxes, a.memberId);
      return `تم تسجيل اعتذارك عن طلب ${a.orderRef}. سنعرض العلب على بقية الأسر.\nNoted: you declined order ${a.orderRef}. We'll offer the boxes to the other families.${tail}`;
    }
    const pledged = n === 1 ? a.boxes : Math.min(n, a.boxes);
    const short = a.boxes - pledged;
    const order = await s.get<Order>("orders", a.orderId);
    const shareAed = order ? memberShareAed(pledged, order.pricing) : a.shareAed;
    await s.put("allocations", a.id, { ...a, status: "accepted", boxes: pledged, shareAed, offeredBoxes: short ? a.boxes : undefined, respondedAt: now });
    if (short > 0) {
      await returnStock(a.memberId, short);
      await openDemand(a.orderId, short, a.memberId);
      return `شكراً! سجلنا ${pledged} علبة من ${a.boxes} (طلب ${a.orderRef}). سنعرض الـ ${short} الباقية على بقية الأسر.\nThanks! You pledged ${pledged} of ${a.boxes} boxes for ${a.orderRef}. We'll offer the other ${short} to the other families.${tail}`;
    }
    const over = n > a.boxes ? `\nWe noted all ${a.boxes} boxes of your share. If more boxes open up, we'll message you. / سجلنا حصتك كاملة.` : "";
    // Boxes may have opened up while this family's share was pending: offer them now.
    const open = order && (order.openBoxes ?? 0) > 0 ? order.openBoxes! : 0;
    const offer = open ? `\n${open} more boxes on ${a.orderRef} still need a maker. Reply with how many you can add. / ما زالت ${open} علبة متاحة، أرسل العدد الذي تستطيع إضافته.` : "";
    return `شكراً! تم تسجيل قبولك لـ ${pledged} علبة (طلب ${a.orderRef}).\nThanks! You accepted ${pledged} boxes for order ${a.orderRef}.${over}${offer}${tail}`;
  }

  // No pending share: a number takes boxes from an order with open demand.
  if (n < 1) return null;
  const members = await getMembers();
  const m = members.find((x) => normalizePhone(x.phone) === p);
  if (!m) return null;
  const orders = (await s.list<Order>("orders")).filter((o) => (o.openBoxes ?? 0) > 0 && (!orderRef || o.ref === orderRef));
  const order = orders[0];
  if (!order) return null;
  const take = Math.min(n, order.openBoxes!, m.stockBoxes);
  if (take <= 0) return `شكراً! لا يوجد لديكم مخزون كافٍ حالياً.\nThanks! Your stock is full for now, so we can't add boxes.`;
  const shareAed = memberShareAed(take, order.pricing);
  const existing = all.find((a) => a.orderId === order.id && a.memberId === m.id && a.status === "accepted");
  if (existing) {
    const boxes = existing.boxes + take;
    await s.put("allocations", existing.id, { ...existing, boxes, shareAed: memberShareAed(boxes, order.pricing), offeredBoxes: existing.offeredBoxes ?? existing.boxes, extra: true });
  } else {
    const row: AllocationRow = {
      id: randomUUID(), orderId: order.id, orderRef: order.ref, memberId: m.id, memberName: m.nameEn, phone: m.phone,
      boxes: take, shareAed, status: "accepted", extra: true, notified: "", createdAt: new Date().toISOString(), respondedAt: new Date().toISOString(),
    };
    await s.put("allocations", row.id, row);
    await s.put("orders", order.id, { ...order, allocationIds: [...order.allocationIds, row.id] });
  }
  await s.put("members", m.id, { ...m, stockBoxes: m.stockBoxes - take });
  const left = order.openBoxes! - take;
  const fresh = (await s.get<Order>("orders", order.id))!;
  await s.put("orders", order.id, { ...fresh, openBoxes: left });
  const tail = left > 0 ? `\n${left} boxes are still open. / ما زالت ${left} علبة متاحة.` : `\nOrder ${order.ref} is now fully covered. / اكتمل الطلب.`;
  return `شكراً! أضفنا لك ${take} علبة في طلب ${order.ref} (${shareAed.toLocaleString("en")} درهم).\nThanks! ${take} more boxes for you on ${order.ref}, AED ${shareAed.toLocaleString("en")}.${tail}`;
}

async function returnStock(memberId: string, delta: number) {
  const s = store();
  const m = await s.get<Member>("members", memberId);
  if (m) await s.put("members", memberId, { ...m, stockBoxes: m.stockBoxes + delta });
}

/** Add boxes to an order's open demand and offer them on WhatsApp to every other family with stock and no pending share. */
async function openDemand(orderId: string, boxes: number, fromMemberId: string) {
  const s = store();
  const order = await s.get<Order>("orders", orderId);
  if (!order || boxes <= 0) return;
  const openBoxes = (order.openBoxes ?? 0) + boxes;
  await s.put("orders", orderId, { ...order, openBoxes });
  const allocs = (await s.list<AllocationRow>("allocations")).filter((a) => a.orderId === orderId);
  const t = TIERS[order.pricing.tier];
  const perBox = memberShareAed(1, order.pricing);
  for (const m of await getMembers()) {
    if (m.id === fromMemberId || m.stockBoxes <= 0) continue;
    if (allocs.some((a) => a.memberId === m.id && a.status === "pending")) continue; // they'll hear when they reply
    await send(m.phone,
      `هدايا ليوا – طلب متاح ${order.ref}\n` +
      `${openBoxes} علبة (${t.nameAr}) ما زالت بحاجة إلى منتج، ${perBox} درهم للعلبة، التسليم قبل ${order.deliverBy} – ${order.city}.\n` +
      `أرسل عدد العلب التي تستطيع تجهيزها.\n\n` +
      `Hadaya Liwa – open demand on ${order.ref}\n` +
      `${openBoxes} ${t.nameEn} boxes still need a maker, AED ${perBox} a box, deliver by ${order.deliverBy}, ${order.city}.\n` +
      `Reply with how many you can make.`);
  }
}

export async function setAllocationStatus(id: string, status: AllocationStatus) {
  const s = store();
  const a = await s.get<AllocationRow>("allocations", id);
  if (!a) throw new Error("No such allocation");
  await s.put("allocations", id, { ...a, status, respondedAt: new Date().toISOString() });
}

/** Demo reset: remove orders, quotes, shares and chat state, and restore member stock.
 *  Member phone numbers set in /admin and the tester log are kept. */
export async function resetDemoData() {
  const s = store();
  const phones = new Map((await s.list<Member>("members")).map((m) => [m.id, m.phone]));
  // The message log (messages) is kept as the record; /phones only shows messages after the reset time.
  for (const c of ["orders", "quotes", "allocations", "conversations", "outbox", "processed_messages", "members"]) await s.clear(c);
  await s.put("meta", "reset", { at: new Date().toISOString() });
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
    openBoxes: order.openBoxes ?? 0, depositPaidAt: order.depositPaidAt ?? null,
    shares: allocs.map((a) => ({ memberId: a.memberId, memberName: a.memberName, boxes: a.boxes, shareAed: a.shareAed, status: a.status, offeredBoxes: a.offeredBoxes ?? null, extra: Boolean(a.extra) })),
  };
}

/** Simulated deposit payment from the checkout page: marks the order paid and tells the families to start. */
export async function payDeposit(ref: string, method: string) {
  const s = store();
  const order = (await s.list<Order>("orders")).find((o) => o.ref === ref);
  if (!order) return { ok: false as const, error: "No such order" };
  if (order.depositPaidAt) return { ok: true as const, already: true, paidAt: order.depositPaidAt, receipt: receiptNo(order) };
  const paidAt = new Date().toISOString();
  await s.put("orders", order.id, { ...order, depositPaidAt: paidAt, depositMethod: method });
  const allocs = (await s.list<AllocationRow>("allocations")).filter((a) => a.orderId === order.id && a.status !== "declined");
  for (const a of allocs) {
    await send(a.phone,
      `هدايا ليوا – ${order.ref}: وصل عربون العميل. يمكنكم البدء بتجهيز ${a.status === "pending" ? "حصتكم" : a.boxes + " علبة"}.\n` +
      `Hadaya Liwa – ${order.ref}: the buyer's deposit is in. You can start preparing ${a.status === "pending" ? "your share" : a.boxes + " boxes"}.`);
  }
  if (order.channel === "whatsapp" && order.conversationId.startsWith("wa:")) {
    await send(order.conversationId.slice(3),
      `Deposit received for ${order.ref}: AED ${order.pricing.depositAed.toLocaleString("en", { minimumFractionDigits: 2 })}. Receipt ${receiptNo(order)}. Thank you!\n` +
      `وصل العربون لطلب ${order.ref}. شكراً لكم!`);
  }
  return { ok: true as const, already: false, paidAt, receipt: receiptNo(order) };
}

const receiptNo = (o: Order) => "RCPT-" + o.ref.slice(3) + "-" + o.id.slice(0, 4).toUpperCase();

/** What the checkout page shows. */
export async function checkoutView(ref: string) {
  const order = (await store().list<Order>("orders")).find((o) => o.ref === ref);
  if (!order) return null;
  const t = TIERS[order.pricing.tier];
  return {
    ref: order.ref, company: order.company, city: order.city, deliverBy: order.deliverBy, createdAt: order.createdAt,
    tierEn: t.nameEn, tierAr: t.nameAr, contentsEn: t.contentsEn, pricing: order.pricing,
    depositPaidAt: order.depositPaidAt ?? null, receipt: order.depositPaidAt ? receiptNo(order) : null,
  };
}

// ---------------------------------------------------------------------------------------------
// Members on WhatsApp: anyone whose number is on a member (members.phone) is a family producer.

const ACCEPT = new Set(["1", "accept", "accepted", "yes", "y", "ok", "okay", "نعم", "قبول", "اقبل", "أقبل", "موافق", "موافقة", "تمام"]);
const DECLINE = new Set(["2", "decline", "declined", "no", "n", "reject", "لا", "رفض", "ارفض", "أرفض", "اعتذر", "أعتذر"]);
const BALANCE = new Set(["my balance", "balance", "earnings", "my earnings", "رصيدي", "رصيد", "الرصيد", "ارباحي", "أرباحي"]);

const clean = (t: string) => toWesternDigits(t).trim().toLowerCase().replace(/[.!?،,؟]+$/g, "").replace(/\s+/g, " ");

/** The member whose WhatsApp number this is, if any. */
export async function memberByPhone(phone: string): Promise<Member | null> {
  const p = normalizePhone(phone);
  if (!p) return null;
  return (await getMembers()).find((m) => m.phone && normalizePhone(m.phone) === p) ?? null;
}

const money = (n: number) => n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "my balance" / "رصيدي": the member's earnings line. */
export async function memberBalance(m: Member): Promise<string> {
  const mine = (await store().list<AllocationRow>("allocations")).filter((a) => a.memberId === m.id);
  const accepted = mine.filter((a) => a.status === "accepted");
  const pending = mine.filter((a) => a.status === "pending");
  const acceptedAed = accepted.reduce((t, a) => t + a.shareAed, 0);
  const boxes = accepted.reduce((t, a) => t + a.boxes, 0);
  const refs = [...new Set(accepted.map((a) => a.orderRef))].join(", ");
  const pend = pending.length ? `\n${pending.length} share(s) waiting for your reply (${pending.map((a) => a.orderRef).join(", ")}). / ${pending.length} حصة بانتظار ردك.` : "";
  return (
    `${m.nameAr}: أرباح الموسم ${money(m.seasonEarningsAed)} درهم. الطلبات المقبولة: ${boxes} علبة بقيمة ${money(acceptedAed)} درهم.\n` +
    `${m.nameEn}: earned AED ${money(m.seasonEarningsAed)} this season. Accepted orders: ${boxes} boxes, AED ${money(acceptedAed)}${refs ? ` (${refs})` : ""}.` +
    pend
  );
}

const MEMBER_HELP =
  "هدايا ليوا: رد بـ 1 لقبول حصتك، 2 للاعتذار، أو أرسل عدد العلب. لمعرفة أرباحك أرسل: رصيدي\n" +
  "Hadaya Liwa: reply 1 to accept your share, 2 to decline, or a number of boxes. For your earnings send: my balance";

/**
 * A WhatsApp message from a member's number. Returns the reply, or null if the number is not a member's
 * (then the message goes to Hadi like any buyer's).
 */
export async function handleMemberMessage(phone: string, text: string, orderRef?: string): Promise<string | null> {
  const m = await memberByPhone(phone);
  if (!m) return null;
  const t = clean(text);
  if (BALANCE.has(t)) return memberBalance(m);
  const code = ACCEPT.has(t) ? "1" : DECLINE.has(t) ? "2" : t;
  if (code === "1" || code === "2") {
    // With no share waiting, 1 and 2 mean yes/no, not "1 box": ask for a number instead.
    const s = store();
    const p = normalizePhone(phone);
    const pending = (await s.list<AllocationRow>("allocations")).some((a) => normalizePhone(a.phone) === p && a.status === "pending" && (!orderRef || a.orderRef === orderRef));
    if (!pending) {
      const open = (await s.list<Order>("orders")).find((o) => (o.openBoxes ?? 0) > 0 && (!orderRef || o.ref === orderRef));
      if (open && code === "1") return `ما زالت ${open.openBoxes} علبة متاحة في طلب ${open.ref}. أرسل عدد العلب التي تستطيع تجهيزها، مثلاً 20.\n${open.openBoxes} boxes on ${open.ref} still need a maker. Send how many you can make, e.g. 20.`;
      if (open) return `حسناً، شكراً.\nOK, thanks. No boxes added for ${open.ref}.`;
    }
  }
  const reply = await handleProducerReply(phone, code, orderRef);
  if (reply) return reply;
  if (code === "1" || code === "2") return "لا توجد حصة بانتظار ردك حالياً. أرسل: رصيدي لمعرفة أرباحك.\nNo share is waiting for your reply right now. Send \"my balance\" for your earnings.";
  return MEMBER_HELP;
}
