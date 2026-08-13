import type { Role } from "./roles";

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  /** null = not scoped to a single client (agency admin/team, sees the client switcher) */
  clientId: string | null;
}

// Local, file-based user store for development. Passwords are real bcrypt
// hashes (not plaintext), and sessions are real signed JWTs (see jwt.ts) —
// this is a legitimate, if minimal, auth system. Before shipping this to
// real clients, swap this file for a database-backed user table (Postgres/
// Supabase both work well with the same shape) and add password reset /
// invite flows; everything else in lib/auth is provider-agnostic.
//
// All seed accounts share the password: growthops2026
const SHARED_DEMO_HASH = "$2b$10$fPAiM.X0H1WMOo/p2o0YB.OpjCnvsSRfn8bgO.qJQZ0k2NQ/FlvBG";

export const USERS: User[] = [
  {
    id: "u_admin",
    email: "admin@agency.test",
    name: "Agency Admin",
    passwordHash: SHARED_DEMO_HASH,
    role: "admin",
    clientId: null,
  },
  {
    id: "u_team",
    email: "team@agency.test",
    name: "Agency Team",
    passwordHash: SHARED_DEMO_HASH,
    role: "internal",
    clientId: null,
  },
  {
    id: "u_client_jm",
    email: "client@julianomassarelli.test",
    name: "Juliano Massarelli",
    passwordHash: SHARED_DEMO_HASH,
    role: "client",
    clientId: "juliano-massarelli",
  },
  {
    id: "u_client_demo",
    email: "client@democo.test",
    name: "Demo Client Co.",
    passwordHash: SHARED_DEMO_HASH,
    role: "client",
    clientId: "demo-client",
  },
];

export function findUserByEmail(email: string): User | undefined {
  return USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function findUserById(id: string): User | undefined {
  return USERS.find((u) => u.id === id);
}
