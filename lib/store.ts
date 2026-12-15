// Tiny document store: one Supabase table `docs(collection, id, data, created_at)`.
// Without Supabase it uses Vercel Blob (BLOB_READ_WRITE_TOKEN, created by Vercel for the project),
// and without either it falls back to process memory (local dev and tests only:
// on Vercel, memory is not shared between function instances).
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { get as blobGet, put as blobPut, list as blobList, del as blobDel } from "@vercel/blob";

export interface Store {
  get<T>(collection: string, id: string): Promise<T | null>;
  put<T>(collection: string, id: string, data: T): Promise<void>;
  /** Insert only if absent. Returns false if the id already existed (used for dedupe). */
  insertIfAbsent<T>(collection: string, id: string, data: T): Promise<boolean>;
  list<T>(collection: string): Promise<T[]>;
  /** Delete every document in a collection. */
  clear(collection: string): Promise<void>;
}

class MemoryStore implements Store {
  private data = new Map<string, Map<string, { data: unknown; at: number }>>();
  private col(c: string) {
    if (!this.data.has(c)) this.data.set(c, new Map());
    return this.data.get(c)!;
  }
  async get<T>(c: string, id: string) {
    const row = this.col(c).get(id);
    return row ? (structuredClone(row.data) as T) : null;
  }
  async put<T>(c: string, id: string, data: T) {
    const prev = this.col(c).get(id);
    this.col(c).set(id, { data: structuredClone(data), at: prev?.at ?? Date.now() });
  }
  async insertIfAbsent<T>(c: string, id: string, data: T) {
    if (this.col(c).has(id)) return false;
    await this.put(c, id, data);
    return true;
  }
  async list<T>(c: string) {
    return [...this.col(c).values()].sort((a, b) => a.at - b.at).map((r) => structuredClone(r.data) as T);
  }
  async clear(c: string) {
    this.data.delete(c);
  }
}

class SupabaseStore implements Store {
  constructor(private sb: SupabaseClient) {}
  async get<T>(c: string, id: string) {
    const { data, error } = await this.sb.from("docs").select("data").eq("collection", c).eq("id", id).maybeSingle();
    if (error) throw error;
    return (data?.data as T) ?? null;
  }
  async put<T>(c: string, id: string, data: T) {
    const { error } = await this.sb.from("docs").upsert({ collection: c, id, data }, { onConflict: "collection,id" });
    if (error) throw error;
  }
  async insertIfAbsent<T>(c: string, id: string, data: T) {
    const { error } = await this.sb.from("docs").insert({ collection: c, id, data });
    if (!error) return true;
    if (error.code === "23505") return false; // unique violation
    throw error;
  }
  async list<T>(c: string) {
    const { data, error } = await this.sb.from("docs").select("data").eq("collection", c).order("created_at", { ascending: true }).limit(1000);
    if (error) throw error;
    return (data ?? []).map((r) => r.data as T);
  }
  async clear(c: string) {
    const { error } = await this.sb.from("docs").delete().eq("collection", c);
    if (error) throw error;
  }
}


// Vercel Blob: one private JSON blob per document at <collection>/<id>.json. Reads bypass the cache.
class BlobStore implements Store {
  // Only [A-Za-z0-9_-] in pathnames: other characters become .xx (hex), since '%' gets double-encoded on read.
  private path = (c: string, id: string) => `${c}/${id.replace(/[^A-Za-z0-9_-]/g, (ch) => "." + ch.charCodeAt(0).toString(16))}.json`;
  private async read<T>(pathname: string): Promise<T | null> {
    const r = await blobGet(pathname, { access: "private", useCache: false }).catch(() => null);
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text()) as T;
  }
  async get<T>(c: string, id: string) {
    const doc = await this.read<{ data: T }>(this.path(c, id));
    return doc ? doc.data : null;
  }
  private async write<T>(c: string, id: string, data: T, at: number, overwrite: boolean) {
    await blobPut(this.path(c, id), JSON.stringify({ at, data }), {
      access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: overwrite, cacheControlMaxAge: 60,
    });
  }
  async put<T>(c: string, id: string, data: T) {
    const prev = await this.read<{ at: number }>(this.path(c, id));
    await this.write(c, id, data, prev?.at ?? Date.now(), true);
  }
  async insertIfAbsent<T>(c: string, id: string, data: T) {
    try {
      await this.write(c, id, data, Date.now(), false);
      return true;
    } catch (e) {
      if (await this.read(this.path(c, id))) return false; // already exists
      throw e;
    }
  }
  async list<T>(c: string) {
    const pathnames: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await blobList({ prefix: `${c}/`, cursor, limit: 1000 });
      pathnames.push(...page.blobs.map((b) => b.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    const docs = await Promise.all(pathnames.map((p) => this.read<{ at: number; data: T }>(p)));
    return docs.filter((d): d is { at: number; data: T } => d !== null).sort((a, b) => a.at - b.at).map((d) => d.data);
  }
  async clear(c: string) {
    let cursor: string | undefined;
    do {
      const page = await blobList({ prefix: `${c}/`, cursor, limit: 1000 });
      if (page.blobs.length) await blobDel(page.blobs.map((b) => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
}

const g = globalThis as unknown as { __hadayaStore?: Store };

export function store(): Store {
  if (!g.__hadayaStore) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    g.__hadayaStore = url && key
      ? new SupabaseStore(createClient(url, key, { auth: { persistSession: false } }))
      : process.env.BLOB_READ_WRITE_TOKEN
        ? new BlobStore()
        : new MemoryStore();
  }
  return g.__hadayaStore;
}

export function setStoreForTests(s: Store | undefined) {
  g.__hadayaStore = s;
}
export const newMemoryStore = (): Store => new MemoryStore();

export const storeKind = () =>
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : process.env.BLOB_READ_WRITE_TOKEN ? "vercel-blob" : "memory";
