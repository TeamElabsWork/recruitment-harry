import "server-only";
import { Pool } from "pg";

/**
 * Server-only PostgreSQL pool (Neon, Supabase or any Postgres).
 * DATABASE_URL is read on the server and never sent to the browser.
 * The pool is cached on globalThis so dev hot-reloads don't leak connections.
 */

const globalForPg = globalThis as unknown as { __elabsPool?: Pool };

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not configured");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DatabaseNotConfiguredError();
  if (!globalForPg.__elabsPool) {
    const local = /localhost|127\.0\.0\.1/.test(url);
    globalForPg.__elabsPool = new Pool({
      connectionString: url,
      // Hosted Postgres (Neon / Supabase) requires TLS; local dev usually doesn't.
      ssl: local ? undefined : { rejectUnauthorized: process.env.DATABASE_SSL_NO_VERIFY !== "1" },
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
  }
  return globalForPg.__elabsPool;
}
