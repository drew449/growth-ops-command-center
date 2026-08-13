import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getClient } from "@/lib/data/clients";
import { CLIENT_COOKIE } from "@/lib/data/selected-client";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role === "client") {
    // Client-role users don't get to switch — they're locked to their own account.
    return NextResponse.json({ error: "Not permitted" }, { status: 403 });
  }

  const { clientId } = await req.json();
  if (typeof clientId !== "string" || !getClient(clientId)) {
    return NextResponse.json({ error: "Unknown client" }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(CLIENT_COOKIE, clientId, {
    httpOnly: false, // read by the client-switcher UI too; not sensitive
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
