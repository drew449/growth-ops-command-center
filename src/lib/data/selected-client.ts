import "server-only";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth/session";
import { listClients, defaultClientId, getClient } from "./clients";

export const CLIENT_COOKIE = "ipgd_client";

// Resolves which client's dashboard the current request should show.
// - Client-role users are always locked to their own clientId (ignores the
//   switcher cookie entirely, even if someone tampers with it client-side —
//   this is enforced server-side on every call).
// - Admin/internal users can switch between clients; their choice is
//   remembered in a cookie and defaults to the first client in the registry.
export async function getEffectiveClientId(): Promise<string> {
  const session = await getSession();

  if (session?.role === "client" && session.clientId) {
    return session.clientId;
  }

  const store = await cookies();
  const cookieValue = store.get(CLIENT_COOKIE)?.value;
  if (cookieValue && getClient(cookieValue)) {
    return cookieValue;
  }

  return defaultClientId();
}

export function listSwitchableClients() {
  return listClients();
}
