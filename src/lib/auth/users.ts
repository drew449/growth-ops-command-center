import "server-only";
import db from "../db/client";
import type { Role } from "./roles";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  clientId: string | null;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: Role;
  client_id: string | null;
}

function fromRow(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    role: row.role,
    clientId: row.client_id,
  };
}

export function findUserByEmail(email: string): User | undefined {
  const row = db.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE").get(email) as UserRow | undefined;
  return row ? fromRow(row) : undefined;
}

export function findUserById(id: string): User | undefined {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ? fromRow(row) : undefined;
}

export function listUsers(): User[] {
  const rows = db.prepare("SELECT * FROM users ORDER BY email").all() as UserRow[];
  return rows.map(fromRow);
}
