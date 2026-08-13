// Explicitly (re)seed the four demo accounts. Useful after wiping the DB,
// or in a deploy environment where you'd rather run this once deliberately
// than rely on the auto-seed-if-empty behavior in lib/db/client.ts.
//
// Usage: npm run db:seed
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import path from "node:path";
import fs from "node:fs";

const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);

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

const demoHash = bcrypt.hashSync("growthops2026", 10);
const rows: [string, string, string, string, string, string | null][] = [
  ["u_admin", "admin@agency.test", "Agency Admin", demoHash, "admin", null],
  ["u_team", "team@agency.test", "Agency Team", demoHash, "internal", null],
  ["u_client_jm", "client@julianomassarelli.test", "Juliano Massarelli", demoHash, "client", "juliano-massarelli"],
  ["u_client_demo", "client@democo.test", "Demo Client Co.", demoHash, "client", "demo-client"],
];

const upsert = db.prepare(`
  INSERT INTO users (id, email, name, password_hash, role, client_id)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET email=excluded.email, name=excluded.name, password_hash=excluded.password_hash, role=excluded.role, client_id=excluded.client_id
`);

const run = db.transaction((data: typeof rows) => {
  for (const row of data) upsert.run(...row);
});
run(rows);

console.log(`Seeded ${rows.length} demo users into ${DB_PATH}.`);
db.close();
