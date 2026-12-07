import { Pool } from "pg";

// The site's own Postgres, reached directly. One pool per process: a pool per request would open a connection for
// every visitor and exhaust the database's limit. The gallery's media table lives here and nothing else does - the
// certificates, people and messages all live in the system's API.
//
// Supabase's transaction pooler (port 6543) presents a certificate this app does not verify, so the connection string
// decides whether verification is on. Everything else keeps Node's default.
const connectionString = process.env.DATABASE_URL;

const globalForDb = globalThis as unknown as { sitePool?: Pool };

export const sitePool =
  globalForDb.sitePool ??
  new Pool({
    connectionString,
    ssl: connectionString?.includes("supabase.com") ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") globalForDb.sitePool = sitePool;
