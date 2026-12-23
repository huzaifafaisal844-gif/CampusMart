import "server-only";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

// One pool per server process. On serverless hosts DATABASE_URL must point at a pooler
// (Neon "-pooler" host / PgBouncer) so many short-lived instances don't exhaust Postgres connections.
const globalForDb = globalThis as unknown as { pool?: Pool };
export const pool = globalForDb.pool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX ?? 10),
  idleTimeoutMillis: 10_000,
});
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

// Slow-query log: every query through the pool is timed; slow ones are logged as structured JSON.
const SLOW_MS = Number(process.env.SLOW_QUERY_MS ?? 200);
if (!(pool as Pool & { __timed?: boolean }).__timed) {
  const query = pool.query.bind(pool) as (...a: unknown[]) => Promise<unknown>;
  (pool as unknown as { query: unknown }).query = (...args: unknown[]) => {
    const start = performance.now();
    const p = query(...args);
    p.then(() => {
      const ms = performance.now() - start;
      if (ms > SLOW_MS) {
        const text = typeof args[0] === "string" ? args[0] : (args[0] as { text?: string })?.text;
        console.warn(JSON.stringify({ level: "warn", msg: "slow_query", durationMs: Math.round(ms), sql: text?.replace(/\s+/g, " ").slice(0, 300) }));
      }
    }, () => {});
    return p;
  };
  (pool as Pool & { __timed?: boolean }).__timed = true;
}

export const db = drizzle(pool, { schema, logger: process.env.LOG_SQL === "1" });
export * from "./schema";
