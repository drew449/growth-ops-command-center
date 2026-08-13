import "server-only";
import { cookies } from "next/headers";
import { verifySession, type SessionPayload } from "./jwt";

export const SESSION_COOKIE = "ipgd_session";

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}
