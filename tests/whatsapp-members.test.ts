import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/agent", () => ({ chat: vi.fn(async () => "Marhaba, I'm Hadi!") }));

import { newMemoryStore, setStoreForTests, store } from "../lib/store";
import { createQuote, confirmOrder, handleMemberMessage, AllocationRow } from "../lib/orders";
import { handleInbound, GET } from "../lib/api/whatsapp";
import { chat } from "@/lib/agent";
import { LoggedMessage, recentMessages } from "../lib/messaging";

const TODAY = "2026-12-15";
const M1 = "+971500000001", M4 = "+971500000004", BUYER = "+971509999999";

async function order() {
  const q = (await createQuote({ qty: 250, tier: "signature", deliver_by: "2026-12-28", city: "Abu Dhabi", company: "Test Co" }, "c1", TODAY)) as unknown as { quote_id: string };
  return (await confirmOrder(q.quote_id, "c1", "web", TODAY)) as unknown as { order_ref: string };
}
const share = async (memberId: string) => (await store().list<AllocationRow>("allocations")).find((a) => a.memberId === memberId)!;

describe("members on WhatsApp", () => {
  beforeEach(() => {
    setStoreForTests(newMemoryStore());
    for (const k of ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM", "TWILIO_SANDBOX_JOIN_CODE", "NEXT_PUBLIC_SANDBOX_JOIN"]) delete process.env[k];
    vi.mocked(chat).mockClear();
  });

  it("sends each member their share in Arabic and English", async () => {
    const { order_ref } = await order();
    const msgs = await recentMessages(`wa:${M1}`);
    expect(msgs).toHaveLength(1);
    expect(msgs[0].body).toContain(`Order ${order_ref}: 107 x 500 g Khalas dates, you earn AED 9,148.50`);
    expect(msgs[0].body).toContain("Reply 1 to accept, 2 to decline");
    expect(msgs[0].body).toContain(`طلب ${order_ref}`);
  });

  it("accepts with نعم, declines with 'decline', and answers رصيدي / my balance", async () => {
    await order();
    expect(await handleMemberMessage(M1, "نعم")).toContain("accepted 107 boxes");
    expect((await share("m1")).status).toBe("accepted");
    expect(await handleMemberMessage(M4, "Decline")).toContain("declined");
    expect((await share("m4")).status).toBe("declined");

    const bal = await handleMemberMessage(M1, "رصيدي");
    expect(bal).toContain("Accepted orders: 107 boxes, AED 9,148.50");
    expect(bal).toContain("earned AED 4,200.00 this season");
    expect(await handleMemberMessage(M1, "My balance")).toBe(bal);
    // Nothing pending any more, but m4's 19 boxes are open: "1" asks for a number instead of pledging 1 box.
    expect(await handleMemberMessage(M1, "1")).toContain("19 boxes on HL-");
    expect(await handleMemberMessage(M1, "20")).toContain("19 more boxes for you");
    expect(await handleMemberMessage(M1, "1")).toContain("No share is waiting");
    expect(await handleMemberMessage(M1, "hello")).toContain("my balance");
  });

  it("does not treat other numbers as members", async () => {
    expect(await handleMemberMessage(BUYER, "1")).toBeNull();
  });

  it("routes a member's message to the producer flow and anyone else's to Hadi, logging both", async () => {
    await order();
    await handleInbound({ id: "SM1", from: M1, body: "accept" });
    expect((await share("m1")).status).toBe("accepted");
    expect(chat).not.toHaveBeenCalled();

    await handleInbound({ id: "SM2", from: BUYER, body: "We need 150 boxes" });
    expect(chat).toHaveBeenCalledWith(`wa:${BUYER}`, "whatsapp", "We need 150 boxes");

    const buyerLog = await recentMessages(`wa:${BUYER}`);
    expect(buyerLog.map((m) => [m.direction, m.body])).toEqual([["in", "We need 150 boxes"], ["out", "Marhaba, I'm Hadi!"]]);
    const memberLog = await recentMessages(`wa:${M1}`);
    expect(memberLog.map((m) => m.direction)).toEqual(["out", "in", "out"]); // share, "accept", thanks
    const conv = await store().get<{ role: string; memberId: string; messageCount: number }>("conversations", `wa:${M1}`);
    expect(conv).toMatchObject({ role: "member", memberId: "m1", messageCount: 3 });
    expect((await store().list<LoggedMessage>("messages")).every((m) => m.id && m.at && m.conversationId)).toBe(true);
  });

  it("returns the newest messages of a conversation, oldest first", async () => {
    for (let i = 0; i < 5; i++) await store().put("messages", `id${i}`, { conversationId: i % 2 ? "a" : "b", n: i });
    expect((await store().findRecent<{ n: number }>("messages", "conversationId", "b", 2)).map((m) => m.n)).toEqual([2, 4]);
  });

  it("shows sandbox join details only when WhatsApp is configured", async () => {
    expect(await (await GET()).json()).toEqual({ live: false });
    Object.assign(process.env, { TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "tok", TWILIO_WHATSAPP_FROM: "whatsapp:+14155238886", TWILIO_SANDBOX_JOIN_CODE: "silver-lamp" });
    const j = await (await GET()).json();
    expect(j).toMatchObject({ live: true, number: "+1 415 523 8886", join: "join silver-lamp", link: "https://wa.me/14155238886?text=join%20silver-lamp" });
    expect(j.qr).toContain("<svg");
  });
});
