// Hadaya Liwa pricing and allocation rules. Pure functions, no I/O.
// All money is computed in fils (1 AED = 100 fils) to avoid floating-point drift.

export type TierId = "essential" | "signature" | "heritage";

export const TIERS: Record<TierId, { id: TierId; priceAed: number; nameEn: string; nameAr: string; contentsEn: string; contentsAr: string }> = {
  essential: {
    id: "essential", priceAed: 60, nameEn: "Essential", nameAr: "أساسي",
    contentsEn: "Liwa dates (500 g) + bilingual greeting card",
    contentsAr: "تمور ليوا (500 غ) + بطاقة تهنئة بلغتين",
  },
  signature: {
    id: "signature", priceAed: 90, nameEn: "Signature", nameAr: "مميز",
    contentsEn: "Premium dates, date paste, bakhoor, Sadu-wrapped box",
    contentsAr: "تمور فاخرة، معجون تمر، بخور، علبة مغلفة بالسدو",
  },
  heritage: {
    id: "heritage", priceAed: 160, nameEn: "Heritage", nameAr: "تراثي",
    contentsEn: "Premium dates, honey, bakhoor, handwoven Sadu piece, wooden box",
    contentsAr: "تمور فاخرة، عسل، بخور، قطعة سدو منسوجة يدوياً، صندوق خشبي",
  },
};

export const VAT_RATE = 0.05;
export const DEPOSIT_RATE = 0.3;
export const MIN_LEAD_DAYS = 7;
/** Orders are taken up to a year ahead. */
export const MAX_LEAD_DAYS = 365;

export function discountPct(qty: number): number {
  if (qty >= 500) return 8;
  if (qty >= 200) return 5;
  return 0;
}

/** Highest tier whose box price fits the per-box budget, or null. */
export function tierForBudget(budgetPerBoxAed: number): TierId | null {
  const fits = (Object.values(TIERS) as (typeof TIERS)[TierId][])
    .filter((t) => t.priceAed <= budgetPerBoxAed)
    .sort((a, b) => b.priceAed - a.priceAed);
  return fits[0]?.id ?? null;
}

const toFils = (aed: number) => Math.round(aed * 100);
const toAed = (fils: number) => fils / 100;

export interface Pricing {
  tier: TierId;
  qty: number;
  unitPriceAed: number;
  subtotalAed: number;
  discountPct: number;
  discountAed: number;
  netAed: number;
  vatAed: number;
  totalAed: number;
  depositAed: number;
  balanceAed: number;
}

export function price(qty: number, tier: TierId): Pricing {
  if (!Number.isInteger(qty) || qty < 1) throw new Error("Quantity must be a whole number of at least 1 box");
  const t = TIERS[tier];
  if (!t) throw new Error(`Unknown tier: ${tier}`);
  const pct = discountPct(qty);
  const subtotal = toFils(t.priceAed) * qty;
  const discount = Math.round((subtotal * pct) / 100);
  const net = subtotal - discount;
  const vat = Math.round(net * VAT_RATE);
  const total = net + vat;
  const deposit = Math.round(total * DEPOSIT_RATE);
  return {
    tier, qty, unitPriceAed: t.priceAed,
    subtotalAed: toAed(subtotal), discountPct: pct, discountAed: toAed(discount),
    netAed: toAed(net), vatAed: toAed(vat), totalAed: toAed(total),
    depositAed: toAed(deposit), balanceAed: toAed(total - deposit),
  };
}

/** Whole days from `today` to `deliverBy` (both YYYY-MM-DD, compared as UTC calendar dates). */
export function daysUntil(deliverBy: string, today: string): number {
  const a = Date.parse(today + "T00:00:00Z");
  const b = Date.parse(deliverBy + "T00:00:00Z");
  if (Number.isNaN(a) || Number.isNaN(b)) throw new Error("Dates must be YYYY-MM-DD");
  return Math.round((b - a) / 86_400_000);
}

export function checkDeliveryDate(deliverBy: string, today: string): { ok: true; days: number } | { ok: false; days: number; reason: string } {
  const days = daysUntil(deliverBy, today);
  if (days < MIN_LEAD_DAYS) {
    return { ok: false, days, reason: `Delivery date is ${days} day(s) away; we need at least ${MIN_LEAD_DAYS} days.` };
  }
  if (days > MAX_LEAD_DAYS) {
    return { ok: false, days, reason: `Delivery date ${deliverBy} is more than a year away; we take orders up to ${MAX_LEAD_DAYS} days ahead.` };
  }
  return { ok: true, days };
}

export interface MemberStock {
  id: string;
  stockBoxes: number;
  seasonEarningsAed: number;
}

export interface Allocation {
  memberId: string;
  boxes: number;
}

/**
 * Split `qty` boxes across members in proportion to their stock (rounded down),
 * then give the leftover boxes to the member with the lowest season earnings
 * (next-lowest if that member runs out of stock). Members with 0 boxes are omitted.
 */
export function allocate(qty: number, members: MemberStock[]): Allocation[] {
  const pool = members.filter((m) => m.stockBoxes > 0);
  const totalStock = pool.reduce((s, m) => s + m.stockBoxes, 0);
  if (qty > totalStock) throw new Error(`Only ${totalStock} boxes in stock across members; ${qty} requested`);
  const boxes = new Map(pool.map((m) => [m.id, Math.floor((qty * m.stockBoxes) / totalStock)]));
  let leftover = qty - [...boxes.values()].reduce((s, b) => s + b, 0);
  const byEarnings = [...pool].sort((a, b) => a.seasonEarningsAed - b.seasonEarningsAed || a.id.localeCompare(b.id));
  for (const m of byEarnings) {
    if (leftover === 0) break;
    const room = m.stockBoxes - boxes.get(m.id)!;
    const give = Math.min(room, leftover);
    boxes.set(m.id, boxes.get(m.id)! + give);
    leftover -= give;
  }
  return pool.map((m) => ({ memberId: m.id, boxes: boxes.get(m.id)! })).filter((a) => a.boxes > 0);
}

/** A member's share value: their boxes at the discounted unit price, before VAT. */
export function memberShareAed(boxes: number, p: Pricing): number {
  const unitNetFils = Math.round((toFils(p.unitPriceAed) * (100 - p.discountPct)) / 100);
  return toAed(unitNetFils * boxes);
}
