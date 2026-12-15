import { describe, it, expect, beforeEach, vi } from "vitest";
import twilio from "twilio";

vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: vi.fn() }));
vi.mock("@/lib/agent", () => ({ chat: vi.fn(async () => "hi") }));

import { newMemoryStore, setStoreForTests } from "../lib/store";
import { POST } from "../app/api/whatsapp/route";
import { NextRequest, after } from "next/server";

const URL_ = "https://example.test/api/whatsapp";
function req(params: Record<string, string>, sign = true) {
  const sig = sign ? twilio.getExpectedTwilioSignature("tok", URL_, params) : "bad";
  return new NextRequest(URL_, { method: "POST", body: new URLSearchParams(params).toString(), headers: { "x-twilio-signature": sig, "content-type": "application/x-www-form-urlencoded" } });
}

describe("/api/whatsapp", () => {
  beforeEach(() => {
    process.env.TWILIO_AUTH_TOKEN = "tok";
    process.env.PUBLIC_BASE_URL = "https://example.test";
    setStoreForTests(newMemoryStore());
    vi.mocked(after).mockClear();
  });
  it("rejects a bad signature", async () => {
    const r = await POST(req({ MessageSid: "SM1", From: "whatsapp:+971500000009", Body: "hi" }, false));
    expect(r.status).toBe(403);
  });
  it("queues the agent once and ignores a duplicate MessageSid", async () => {
    const p = { MessageSid: "SM2", From: "whatsapp:+971500000009", Body: "100 boxes" };
    expect((await POST(req(p))).status).toBe(200);
    expect((await POST(req(p))).status).toBe(200);
    expect(vi.mocked(after)).toHaveBeenCalledTimes(1);
  });
});
