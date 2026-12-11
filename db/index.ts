import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Neon serverless (HTTP) driver ─ ideal for Vercel. Uses the POOLED DATABASE_URL.
 * Note: the HTTP driver does not support interactive transactions. Multi-statement
 * atomic work uses `db.batch([...])` (a single implicit transaction) ─ see lib/data/write helpers.
 */
export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    // Lazily fail only when a query actually runs, so builds and static pages work without a DB.
    return new Proxy({} as ReturnType<typeof build>, {
      get() {
        throw new Error("DATABASE_URL is not configured.");
      },
    });
  }
  return build(url);
}

function build(url: string) {
  return drizzle(neon(url), { schema });
}

const globalForDb = globalThis as unknown as { __db?: ReturnType<typeof build> };

export const db = globalForDb.__db ?? createDb();
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;

export { schema };
