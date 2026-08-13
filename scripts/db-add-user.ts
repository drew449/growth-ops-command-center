// Add (or update) a single real user — a stopgap for onboarding an actual
// client login before there's a proper invite flow / admin UI.
//
// Usage: npm run db:add-user -- --email=someone@client.com --name="Someone" \
//   --role=client --clientId=juliano-massarelli --password=changeme123
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import path from "node:path";
import crypto from "node:crypto";

function arg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found?.slice(prefix.length);
}

const email = arg("email");
const name = arg("name");
const role = arg("role");
const clientId = arg("clientId") ?? null;
const password = arg("password");

if (!email || !name || !role || !password) {
  console.error(
    "Usage: npm run db:add-user -- --email=... --name=... --role=admin|internal|client --password=... [--clientId=...]"
  );
  process.exit(1);
}
if (!["admin", "internal", "client"].includes(role)) {
  console.error(`Invalid role "${role}" — must be admin, internal, or client.`);
  process.exit(1);
}
if (role === "client" && !clientId) {
  console.error('Client-role users need --clientId (matching an id in lib/data/clients.ts).');
  process.exit(1);
}

const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");
const db = new Database(DB_PATH);
const passwordHash = bcrypt.hashSync(password, 10);
const id = `u_${crypto.randomUUID().slice(0, 8)}`;

db.prepare(
  `INSERT INTO users (id, email, name, password_hash, role, client_id) VALUES (?, ?, ?, ?, ?, ?)
   ON CONFLICT(email) DO UPDATE SET name=excluded.name, password_hash=excluded.password_hash, role=excluded.role, client_id=excluded.client_id`
).run(id, email, name, passwordHash, role, clientId);

console.log(`Upserted user ${email} (role: ${role}${clientId ? `, client: ${clientId}` : ""}).`);
db.close();
