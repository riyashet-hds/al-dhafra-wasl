import { describe, it, expect, beforeEach } from "vitest";
import { newMemoryStore, setStoreForTests, store } from "../lib/store";
import { scriptedTurn, ScriptState, parseDate } from "../lib/scripted-agent";
import { handleProducerReply, AllocationRow } from "../lib/orders";
import { LoggedMessage } from "../lib/messaging";

const TODAY = "2026-12-15";
async function run(turns: string[], cid = "c1") {
  const s: ScriptState = {};
  const out: string[] = [];
  for (const t of turns) out.push(await scriptedTurn(s, t, cid, "web", TODAY));
  return { s, out };
}

describe("parseDate", () => {
  it("reads common formats and rolls past dates into next year", () => {
    expect(parseDate("10 January", TODAY)).toBe("2027-01-10");
    expect(parseDate("10 يناير", TODAY)).toBe("2027-01-10");
    expect(parseDate("٢٨ ديسمبر", TODAY)).toBe("2026-12-28");
    expect(parseDate("28/12", TODAY)).toBe("2026-12-28");
    expect(parseDate("2027-02-01", TODAY)).toBe("2027-02-01");
    expect(parseDate("in 3 days", TODAY)).toBe("2026-12-18");
    expect(parseDate("بعد 10 أيام", TODAY)).toBe("2026-12-25");
  });
});

describe("scripted demo assistant", () => {
  beforeEach(() => setStoreForTests(newMemoryStore()));

  it("takes an English order to a confirmed order and notifies the simulated phones", async () => {
    const { out } = await run(["Hi", "250", "Signature", "28 December", "Abu Dhabi", "Tatweer Test LLC", "yes"]);
    expect(out[0]).toMatch(/How many/);
    expect(out[5]).toContain("Total: AED 22,443.75");
    expect(out[5]).toContain("30% deposit: AED 6,733.13");
    expect(out[5]).toMatch(/link to pay the deposit/);
    expect(out[6]).toMatch(/Order confirmed. Reference: HL-\d{4}/);
    expect(out[6]).toMatch(/\/pay\/HL-\d{4}/);
    const outbox = (await store().list<LoggedMessage>("messages")).filter((m) => m.channel === "simulated" && m.direction === "out");
    expect(outbox.length).toBe(4);
    expect(outbox[0].body).toContain("Order HL-");
    expect(outbox[0].body).toContain("107 x 500 g Khalas dates, you earn AED 9,148.50");
    expect(await handleProducerReply("+971500000001", "1")).toContain("accepted");
    const a = (await store().list<AllocationRow>("allocations")).find((x) => x.memberId === "m1")!;
    expect(a.status).toBe("accepted");
  });

  it("works in Arabic, rejects a date under 7 days and picks a tier from a budget", async () => {
    const { out } = await run(["مرحبا، نحتاج ٦٠٠ علبة هدايا", "ميزانيتنا 100 درهم للعلبة", "بعد 3 أيام", "10 يناير", "دبي", "شركة الاختبار", "نعم"]);
    expect(out[0]).toContain("فئة");
    expect(out[2]).toContain("7 أيام");
    expect(out[5]).toContain("مميز");
    expect(out[5]).toContain("خصم 8%");
    expect(out[5]).toContain("52,164.00");
    expect(out[6]).toContain("تم تأكيد طلبكم");
  });

  it("takes several details in one message and lets the buyer decline a quote", async () => {
    const { s, out } = await run(["We need 120 Essential boxes for Dubai by 2027-01-20", "ACME", "no"]);
    expect(out[0]).toMatch(/company/);
    expect(out[1]).toContain("Total: AED 7,560.00");
    expect(out[2]).toMatch(/change/);
    expect(s.quoteId).toBeUndefined();
    expect(await store().list("orders")).toHaveLength(0);
  });
});
