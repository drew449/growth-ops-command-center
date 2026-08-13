import "server-only";
import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import bcrypt from "bcryptjs";

// Real, file-based SQLite database — the actual step up from the flat
// lib/auth/users.ts array this project started with. No external account
// or connection string needed, so this didn't have to wait on anything.
// It's still meant as a stepping stone: the query surface below
// (getUserByEmail/getUserById/listUsers) is the only thing the rest of the
// app touches, so swapping this file for a Postgres/Supabase client later
// is a contained change.
const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);

// `next build` spins up several worker processes that each import this
// module concurrently against the same SQLite file — without retry logic,
// the schema-creation/seed statements below race and throw SQLITE_BUSY.
// This is a synchronous, blocking retry (Atomics.wait) since better-sqlite3
// itself is synchronous; only used during the one-time init below.
function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
function withRetry<T>(fn: () => T, attempts = 20): T {
  for (let i = 0; i < attempts; i++) {
    try {
      return fn();
    } catch (err) {
      const busy = err instanceof Error && /SQLITE_BUSY|database is locked/i.test(err.message);
      if (!busy || i === attempts - 1) throw err;
      sleepSync(25 * (i + 1));
    }
  }
  throw new Error("unreachable");
}

withRetry(() => {
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'internal', 'client')),
      client_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS connections (
      id TEXT PRIMARY KEY,
      offer_id TEXT NOT NULL REFERENCES offers(id),
      source_type TEXT NOT NULL CHECK (source_type IN ('close', 'airtable', 'gohighlevel', 'google_sheets')),
      credentials_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(offer_id, source_type)
    );
  `);
});

withRetry(() => {
  const insertOffer = db.prepare("INSERT OR IGNORE INTO offers (id, name, is_demo) VALUES (?, ?, ?)");
  const seedOffers: [string, string, number][] = [
    ["juliano-massarelli", "Juliano Massarelli", 0],
    ["chris-barrera", "Chris Barrera", 0],
    ["demo-client", "Demo Client Co.", 1],
  ];
  const insertOffers = db.transaction((rows: typeof seedOffers) => {
    for (const row of rows) insertOffer.run(...row);
  });
  insertOffers(seedOffers);
});

// Dev convenience only: seeds the four demo accounts (documented in the
// README) if they don't already exist, so `npm run dev` works with zero
// setup. Remove this block — and run `npm run db:seed` explicitly instead —
// before this ever holds real client credentials.
withRetry(() => {
  const demoHash = bcrypt.hashSync("growthops2026", 10);
  const insert = db.prepare(
    "INSERT OR IGNORE INTO users (id, email, name, password_hash, role, client_id) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const seedRows: [string, string, string, string, string, string | null][] = [
    ["u_admin", "admin@agency.test", "Agency Admin", demoHash, "admin", null],
    ["u_team", "team@agency.test", "Agency Team", demoHash, "internal", null],
    ["u_client_jm", "client@julianomassarelli.test", "Juliano Massarelli", demoHash, "client", "juliano-massarelli"],
    ["u_client_demo", "client@democo.test", "Demo Client Co.", demoHash, "client", "demo-client"],
  ];
  const insertMany = db.transaction((rows: typeof seedRows) => {
    for (const row of rows) insert.run(...row);
  });
  insertMany(seedRows);
});

export default db;
