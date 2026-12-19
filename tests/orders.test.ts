import { describe, it, expect, beforeEach } from "vitest";
import { newMemoryStore, setStoreForTests, store } from "../lib/store";
import { createQuote, confirmOrder, handleProducerReply, getMembers, updateMember, AllocationRow } from "../lib/orders";

const TODAY = "2026-12-15";

describe("order flow: quote → confirm → producer replies", () => {
  beforeEach(() => setStoreForTests(newMemoryStore()));

  it("rejects delivery under 7 days", async () => {
    const r = await createQuote({ qty: 50, tier: "essential", deliver_by: "2026-12-20", city: "Abu Dhabi", company: "ACME" }, "c1", TODAY);
    expect(r.ok).toBe(false);
  });

  it("picks a tier from a budget", async () => {
    const r = await createQuote({ qty: 10, budget_per_box_aed: 100, deliver_by: "2027-01-10", city: "Dubai", company: "ACME" }, "c1", TODAY);
    expect(r).toMatchObject({ ok: true, tier_name: "Signature", unitPriceAed: 90 });
  });

  it("runs the full flow and records accept/decline", async () => {
    const ms = await getMembers();
    await updateMember(ms[0].id, { phone: "+971500000001" });
    await updateMember(ms[3].id, { phone: "whatsapp:+971 50 000 0004" });

    const q = await createQuote({ qty: 250, tier: "signature", deliver_by: "2026-12-28", city: "Abu Dhabi", company: "ADNOC Test" }, "c1", TODAY);
    expect(q).toMatchObject({ ok: true, totalAed: 22443.75, depositAed: 6733.13 });
    const quoteId = (q as unknown as { quote_id: string }).quote_id;

    expect((await confirmOrder(quoteId, "someone-else", "web", TODAY)).ok).toBe(false);
    const c = await confirmOrder(quoteId, "c1", "web", TODAY);
    expect(c).toMatchObject({ ok: true, producers_notified: 4 });
    // Confirming twice does not create a second order.
    expect(await confirmOrder(quoteId, "c1", "web", TODAY)).toMatchObject({ ok: true, already_confirmed: true });
    expect((await store().list("orders")).length).toBe(1);

    const allocs = await store().list<AllocationRow>("allocations");
    expect(allocs.map((a) => a.boxes)).toEqual([107, 71, 53, 19]);
    expect((await getMembers()).map((m) => m.stockBoxes)).toEqual([193, 129, 97, 31]);

    expect(await handleProducerReply("whatsapp:+971500000001", "hello")).toBeNull();
    expect(await handleProducerReply("whatsapp:+971599999999", "1")).toBeNull();
    expect(await handleProducerReply("whatsapp:+971500000001", "1")).toContain("accepted");
    expect(await handleProducerReply("+971500000004", "٢")).toContain("declined");

    const after = await store().list<AllocationRow>("allocations");
    expect(after.find((a) => a.memberId === "m1")!.status).toBe("accepted");
    expect(after.find((a) => a.memberId === "m4")!.status).toBe("declined");
    expect(after.find((a) => a.memberId === "m2")!.status).toBe("pending");
  });
});

describe("resetDemoData", () => {
  beforeEach(() => setStoreForTests(newMemoryStore()));
  it("clears orders and restores stock but keeps phones and test logs", async () => {
    const { resetDemoData } = await import("../lib/orders");
    await getMembers();
    await updateMember("m1", { phone: "+971555555555" });
    const q = (await createQuote({ qty: 100, tier: "essential", deliver_by: "2027-01-10", city: "Dubai", company: "X" }, "c", TODAY)) as unknown as { quote_id: string };
    await confirmOrder(q.quote_id, "c", "web", TODAY);
    await store().put("test_logs", "t1", { name: "A" });
    await resetDemoData();
    expect(await store().list("orders")).toHaveLength(0);
    expect(await store().list("allocations")).toHaveLength(0);
    expect(await store().list("test_logs")).toHaveLength(1);
    const ms = await getMembers();
    expect(ms.map((m) => m.stockBoxes)).toEqual([300, 200, 150, 50]);
    expect(ms[0].phone).toBe("+971555555555");
  });
});

describe("pledges and open demand", () => {
  beforeEach(() => setStoreForTests(newMemoryStore()));

  it("a smaller pledge or a decline goes out as open demand that another family can take", async () => {
    await getMembers();
    const q = (await createQuote({ qty: 250, tier: "signature", deliver_by: "2026-12-28", city: "Abu Dhabi", company: "X" }, "c", TODAY)) as unknown as { quote_id: string };
    const { orderStatus } = await import("../lib/orders");
    const c = (await confirmOrder(q.quote_id, "c", "web", TODAY)) as unknown as { order_ref: string };

    // Umm Saeed can only make 80 of her 107.
    expect(await handleProducerReply("+971500000001", "80")).toContain("pledged 80 of 107");
    // Al Qasr Honey declines its 19.
    expect(await handleProducerReply("+971500000004", "2")).toContain("declined");
    let o = (await orderStatus(c.order_ref))!;
    expect(o.openBoxes).toBe(27 + 19);
    // Stock comes back: 300 - 80, and Al Qasr is back to 50.
    expect((await getMembers()).map((m) => m.stockBoxes)).toEqual([220, 129, 97, 50]);

    // Bin Hamad accepts its share and is offered the open boxes in the same reply flow later.
    expect(await handleProducerReply("+971500000002", "1")).toContain("accepted 71");
    // With no pending share, a number takes open demand.
    expect(await handleProducerReply("+971500000002", "30")).toContain("30 more boxes");
    expect(await handleProducerReply("+971500000003", "1")).toContain("accepted 53");
    // She offers 20 but only 16 are still open, which completes the order.
    const last = await handleProducerReply("+971500000003", "٢٠");
    expect(last).toContain("16 more boxes");
    expect(last).toContain("fully covered");
    o = (await orderStatus(c.order_ref))!;
    expect(o.openBoxes).toBe(46 - 30 - 16);
    const shares = Object.fromEntries(o.shares.map((s) => [s.memberId, s.boxes]));
    expect(shares).toEqual({ m1: 80, m2: 101, m3: 69, m4: 19 });
    expect(o.shares.reduce((n, s) => n + (s.status === "accepted" ? s.boxes : 0), 0)).toBe(250);
    // Messages went out offering the open boxes.
    const outbox = await store().list<{ body: string }>("messages");
    expect(outbox.some((m) => m.body.includes("open demand"))).toBe(true);
  });

  it("rejects delivery more than a year away", async () => {
    const r = await createQuote({ qty: 50, tier: "essential", deliver_by: "2030-12-23", city: "Dubai", company: "X" }, "c", TODAY);
    expect(r).toMatchObject({ ok: false });
  });
});
