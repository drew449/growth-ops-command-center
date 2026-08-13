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
db.pragma("journal_mode = WAL");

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
`);

// Dev convenience only: if the table is empty (fresh clone, no seed run
// yet), seed the same four demo accounts documented in the README so
// `npm run dev` still works with zero setup. Remove this block — and run
// `npm run db:seed` explicitly instead — before this ever holds real
// client credentials.
const userCount = (db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number }).count;
if (userCount === 0) {
  const demoHash = bcrypt.hashSync("growthops2026", 10);
  const insert = db.prepare(
    "INSERT INTO users (id, email, name, password_hash, role, client_id) VALUES (?, ?, ?, ?, ?, ?)"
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
  console.log(`[db] Seeded ${seedRows.length} demo users into ${DB_PATH} (first run only).`);
}

export default db;
