import "server-only";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./roles";

export interface SessionPayload {
  sub: string; // user id
  email: string;
  name: string;
  role: Role;
  clientId: string | null;
}

// Resolved lazily (not at module load) so `next build` doesn't require
// AUTH_SECRET to be present — it's only actually needed once the server is
// handling requests. Set a real AUTH_SECRET before deploying (see
// .env.example); this warns loudly at runtime if you forget.
let warned = false;
function getSecret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value && !warned) {
    warned = true;
    console.warn(
      "[auth] AUTH_SECRET is not set — using an insecure development-only fallback. " +
        "Set AUTH_SECRET before deploying (see .env.example)."
    );
  }
  return new TextEncoder().encode(value ?? "dev-only-insecure-secret-change-me");
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
