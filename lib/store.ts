// Tiny document store: one table `docs(collection, id, data, created_at)` in Supabase or Postgres (DATABASE_URL).
// Without either it uses Vercel Blob (BLOB_READ_WRITE_TOKEN, created by Vercel for the project),
// and without either it falls back to process memory (local dev and tests only:
// on Vercel, memory is not shared between function instances).
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { neon } from "@neondatabase/serverless";
import { get as blobGet, put as blobPut, list as blobList, del as blobDel } from "@vercel/blob";

export interface Store {
  get<T>(collection: string, id: string): Promise<T | null>;
  put<T>(collection: string, id: string, data: T): Promise<void>;
  /** Insert only if absent. Returns false if the id already existed (used for dedupe). */
  insertIfAbsent<T>(collection: string, id: string, data: T): Promise<boolean>;
  list<T>(collection: string): Promise<T[]>;
  /** Delete every document in a collection. */
  clear(collection: string): Promise<void>;
  /** The newest `limit` documents whose top-level `field` equals `value`, returned oldest first. */
  findRecent<T>(collection: string, field: string, value: string, limit: number): Promise<T[]>;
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
  async findRecent<T>(c: string, field: string, value: string, limit: number) {
    const hits = (await this.list<Record<string, unknown>>(c)).filter((d) => d[field] === value);
    return hits.slice(-limit) as T[];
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
  async findRecent<T>(c: string, field: string, value: string, limit: number) {
    const { data, error } = await this.sb.from("docs").select("data").eq("collection", c).eq(`data->>${field}`, value)
      .order("created_at", { ascending: false }).limit(limit);
    if (error) throw error;
    return (data ?? []).map((r) => r.data as T).reverse();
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
  async findRecent<T>(c: string, field: string, value: string, limit: number) {
    const hits = (await this.list<Record<string, unknown>>(c)).filter((d) => d[field] === value);
    return hits.slice(-limit) as T[];
  }
}

// Postgres (Neon over HTTP), used when DATABASE_URL is set. Creates its one table on first use.
class PostgresStore implements Store {
  private sql: ReturnType<typeof neon>;
  private ready: Promise<unknown> | null = null;
  constructor(url: string) { this.sql = neon(url); }
  private init() {
    this.ready ??= this.sql`create table if not exists docs (
      collection text not null, id text not null, data jsonb not null,
      created_at timestamptz not null default now(), primary key (collection, id))`;
    return this.ready;
  }
  async get<T>(c: string, id: string) {
    await this.init();
    const rows = (await this.sql`select data from docs where collection = ${c} and id = ${id}`) as { data: T }[];
    return rows[0]?.data ?? null;
  }
  async put<T>(c: string, id: string, data: T) {
    await this.init();
    await this.sql`insert into docs (collection, id, data) values (${c}, ${id}, ${JSON.stringify(data)}::jsonb)
      on conflict (collection, id) do update set data = excluded.data`;
  }
  async insertIfAbsent<T>(c: string, id: string, data: T) {
    await this.init();
    const rows = (await this.sql`insert into docs (collection, id, data) values (${c}, ${id}, ${JSON.stringify(data)}::jsonb)
      on conflict do nothing returning id`) as unknown[];
    return rows.length > 0;
  }
  async list<T>(c: string) {
    await this.init();
    const rows = (await this.sql`select data from docs where collection = ${c} order by created_at, id limit 1000`) as { data: T }[];
    return rows.map((r) => r.data);
  }
  async clear(c: string) {
    await this.init();
    await this.sql`delete from docs where collection = ${c}`;
  }
  async findRecent<T>(c: string, field: string, value: string, limit: number) {
    await this.init();
    const rows = (await this.sql`select data from docs where collection = ${c} and data->>${field} = ${value}
      order by created_at desc, id desc limit ${limit}`) as { data: T }[];
    return rows.map((r) => r.data).reverse();
  }
}

// If the remote store fails (quota, outage), keep the app working from memory on this instance.
class FallbackStore implements Store {
  private failed = false;
  private mem = new MemoryStore();
  constructor(private remote: Store, private name: string) {}
  private async run<R>(f: (s: Store) => Promise<R>): Promise<R> {
    if (!this.failed) {
      try { return await f(this.remote); } catch (e) {
        console.error(`[store] ${this.name} failed, falling back to memory`, e);
        this.failed = true;
      }
    }
    return f(this.mem);
  }
  get kind() { return this.failed ? `memory (${this.name} unavailable)` : this.name; }
  get<T>(c: string, id: string) { return this.run((s) => s.get<T>(c, id)); }
  put<T>(c: string, id: string, d: T) { return this.run((s) => s.put(c, id, d)); }
  insertIfAbsent<T>(c: string, id: string, d: T) { return this.run((s) => s.insertIfAbsent(c, id, d)); }
  list<T>(c: string) { return this.run((s) => s.list<T>(c)); }
  clear(c: string) { return this.run((s) => s.clear(c)); }
  findRecent<T>(c: string, f: string, v: string, n: number) { return this.run((s) => s.findRecent<T>(c, f, v, n)); }
}

const g = globalThis as unknown as { __hadayaStore?: Store };

function baseKind() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  if (process.env.DATABASE_URL) return "postgres";
  if (process.env.BLOB_READ_WRITE_TOKEN && process.env.USE_VERCEL_BLOB !== "0") return "vercel-blob";
  return "memory";
}

export function store(): Store {
  if (!g.__hadayaStore) {
    const k = baseKind();
    g.__hadayaStore =
      k === "supabase" ? new FallbackStore(new SupabaseStore(createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })), k)
      : k === "postgres" ? new FallbackStore(new PostgresStore(process.env.DATABASE_URL!), k)
      : k === "vercel-blob" ? new FallbackStore(new BlobStore(), k)
      : new MemoryStore();
  }
  return g.__hadayaStore;
}

export function setStoreForTests(s: Store | undefined) {
  g.__hadayaStore = s;
}
export const newMemoryStore = (): Store => new MemoryStore();

export const storeKind = () => {
  const s = g.__hadayaStore;
  return s instanceof FallbackStore ? s.kind : baseKind();
};
