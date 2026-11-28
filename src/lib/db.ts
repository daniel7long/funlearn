import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Tiny key-value store.
 *  - Production: Upstash Redis / Vercel KV (REST) when UPSTASH_REDIS_REST_URL / KV_REST_API_URL are set. Data persists.
 *  - Development / no database configured: a JSON file. On Vercel this lives in /tmp, which is NOT permanent.
 */
interface Store {
  mode: "redis" | "file";
  persistent: boolean;
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
}

function redisStore(url: string, token: string): Store {
  const call = async (cmd: unknown[]) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmd),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Redis error ${res.status}`);
    return ((await res.json()) as { result: unknown }).result;
  };
  return {
    mode: "redis",
    persistent: true,
    async get<T>(key: string) {
      const v = (await call(["GET", key])) as string | null;
      return v ? (JSON.parse(v) as T) : null;
    },
    async set(key, value) {
      await call(["SET", key, JSON.stringify(value)]);
    },
  };
}

function fileStore(): Store {
  const dir = process.env.DATA_DIR || (process.env.VERCEL ? os.tmpdir() : path.join(process.cwd(), ".data"));
  const file = path.join(dir, "funlearn-db.json");
  let cache: Record<string, unknown> | null = null;
  const load = () => {
    if (cache) return cache;
    try {
      cache = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      cache = {};
    }
    return cache!;
  };
  return {
    mode: "file",
    persistent: !process.env.VERCEL,
    async get<T>(key: string) {
      return (load()[key] as T) ?? null;
    },
    async set(key, value) {
      load()[key] = value;
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(file, JSON.stringify(cache));
      } catch (e) {
        console.error("Could not write data file", e);
      }
    },
  };
}

const g = globalThis as unknown as { __store?: Store };
export function getStore(): Store {
  if (g.__store) return g.__store;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  g.__store = url && token ? redisStore(url, token) : fileStore();
  return g.__store;
}
