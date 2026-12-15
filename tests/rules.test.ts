import { describe, it, expect } from "vitest";
import { price, discountPct, checkDeliveryDate, allocate, tierForBudget, memberShareAed } from "../lib/rules";
import { SEED_MEMBERS } from "../lib/seed";

describe("tiers and discounts", () => {
  it("uses the three tier prices", () => {
    expect(price(1, "essential").unitPriceAed).toBe(60);
    expect(price(1, "signature").unitPriceAed).toBe(90);
    expect(price(1, "heritage").unitPriceAed).toBe(160);
  });
  it("applies 5% from 200 boxes and 8% from 500", () => {
    expect(discountPct(199)).toBe(0);
    expect(discountPct(200)).toBe(5);
    expect(discountPct(499)).toBe(5);
    expect(discountPct(500)).toBe(8);
  });
  it("picks the best tier for a per-box budget", () => {
    expect(tierForBudget(59)).toBeNull();
    expect(tierForBudget(60)).toBe("essential");
    expect(tierForBudget(100)).toBe("signature");
    expect(tierForBudget(500)).toBe("heritage");
  });
  it("rejects bad quantities", () => {
    expect(() => price(0, "essential")).toThrow();
    expect(() => price(2.5, "essential")).toThrow();
  });
});

describe("delivery date", () => {
  it("rejects anything under 7 days and accepts exactly 7", () => {
    expect(checkDeliveryDate("2026-12-21", "2026-12-15").ok).toBe(false);
    expect(checkDeliveryDate("2026-12-22", "2026-12-15").ok).toBe(true);
    expect(checkDeliveryDate("2026-12-01", "2026-12-15").ok).toBe(false);
  });
});

describe("allocation", () => {
  it("never allocates more than stock and always sums to qty", () => {
    const members = [
      { id: "a", stockBoxes: 3, seasonEarningsAed: 0 },
      { id: "b", stockBoxes: 3, seasonEarningsAed: 10 },
      { id: "c", stockBoxes: 1, seasonEarningsAed: 5 },
    ];
    for (let q = 1; q <= 7; q++) {
      const out = allocate(q, members);
      expect(out.reduce((s, a) => s + a.boxes, 0)).toBe(q);
      for (const a of out) expect(a.boxes).toBeLessThanOrEqual(members.find((m) => m.id === a.memberId)!.stockBoxes);
    }
  });
  it("rejects orders larger than total stock", () => {
    expect(() => allocate(11, [{ id: "a", stockBoxes: 10, seasonEarningsAed: 0 }])).toThrow();
  });
});

describe("worked example: 250 Signature boxes for National Day, seed members", () => {
  // Seed stock: 300 + 200 + 150 + 50 = 700 boxes.
  // Season earnings: Umm Saeed 4,200; Bin Hamad 6,800; Bint Khalifa 3,100; Al Qasr Honey 1,500 (lowest).
  it("prices the order", () => {
    const p = price(250, "signature");
    expect(p.subtotalAed).toBe(22500);   // 250 × 90
    expect(p.discountPct).toBe(5);       // ≥ 200 boxes
    expect(p.discountAed).toBe(1125);
    expect(p.netAed).toBe(21375);
    expect(p.vatAed).toBe(1068.75);      // 5% of 21,375
    expect(p.totalAed).toBe(22443.75);
    expect(p.depositAed).toBe(6733.13);  // 30%, rounded to the fils
    expect(p.balanceAed).toBe(15710.62);
  });
  it("allocates in proportion to stock, leftovers to the lowest earner", () => {
    // 250 × 300/700 = 107.14 → 107
    // 250 × 200/700 =  71.43 →  71
    // 250 × 150/700 =  53.57 →  53
    // 250 ×  50/700 =  17.86 →  17   → sum 248, 2 left over
    // Lowest season earnings is Al Qasr Honey (1,500) → 17 + 2 = 19
    const out = allocate(250, SEED_MEMBERS);
    expect(out).toEqual([
      { memberId: "m1", boxes: 107 },
      { memberId: "m2", boxes: 71 },
      { memberId: "m3", boxes: 53 },
      { memberId: "m4", boxes: 19 },
    ]);
  });
  it("values each member's share at the discounted unit price (85.50 AED)", () => {
    const p = price(250, "signature");
    expect(memberShareAed(107, p)).toBe(9148.5);
    expect(memberShareAed(19, p)).toBe(1624.5);
  });
});

describe("delivery window", () => {
  it("accepts up to a year ahead and rejects later dates", async () => {
    const { checkDeliveryDate } = await import("../lib/rules");
    expect(checkDeliveryDate("2027-12-15", "2026-12-15").ok).toBe(true);
    expect(checkDeliveryDate("2027-12-16", "2026-12-15").ok).toBe(false);
  });
});
