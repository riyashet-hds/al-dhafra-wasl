// Runs only when DATABASE_URL is set (e.g. after `vercel env pull`): checks the Postgres store end to end.
import { afterAll, describe, expect, it } from "vitest";
import { setStoreForTests, store, storeKind } from "@/lib/store";

describe.skipIf(!process.env.DATABASE_URL)("postgres store", () => {
  const c = `test_${Date.now()}`;
  afterAll(async () => { await store().clear(c); setStoreForTests(undefined); });

  it("puts, gets, dedupes, lists in insert order and clears", async () => {
    setStoreForTests(undefined);
    const s = store();
    await s.put(c, "b", { n: 1 });
    await s.put(c, "a", { n: 2 });
    await s.put(c, "b", { n: 3 });
    expect(await s.get(c, "b")).toEqual({ n: 3 });
    expect(await s.insertIfAbsent(c, "a", { n: 9 })).toBe(false);
    expect(await s.insertIfAbsent(c, "z", { n: 4 })).toBe(true);
    expect(await s.list(c)).toEqual([{ n: 3 }, { n: 2 }, { n: 4 }]);
    expect(storeKind()).toBe("postgres");
    await s.clear(c);
    expect(await s.list(c)).toEqual([]);
  });

  it("finds the newest documents by field, oldest first", async () => {
    setStoreForTests(undefined);
    const s = store();
    for (let i = 0; i < 5; i++) await s.put(c, `m${i}`, { conversationId: i % 2 ? "a" : "b", n: i });
    expect((await s.findRecent<{ n: number }>(c, "conversationId", "b", 2)).map((d) => d.n)).toEqual([2, 4]);
  });
});
