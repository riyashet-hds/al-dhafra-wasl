import { afterEach, describe, expect, it, vi } from "vitest";
import { setStoreForTests, store, storeKind } from "@/lib/store";

describe("store fallback", () => {
  afterEach(() => { setStoreForTests(undefined); vi.unstubAllEnvs(); });

  it("keeps working from memory when Vercel Blob is unavailable", async () => {
    vi.stubEnv("SUPABASE_URL", ""); vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_invalid_invalidtoken123");
    setStoreForTests(undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const s = store();
    await s.put("orders", "a", { n: 1 });
    expect(await s.get("orders", "a")).toEqual({ n: 1 });
    expect(await s.insertIfAbsent("orders", "a", { n: 2 })).toBe(false);
    expect(storeKind()).toMatch(/^memory/);
  });
});
