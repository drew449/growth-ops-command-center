"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { permissionsForRole } from "@/lib/auth/roles";
import { createOffer } from "@/lib/data/clients";
import { upsertConnection, deleteConnection } from "@/lib/data/connections";

async function requireAdmin() {
  const session = await getSession();
  if (!session || !permissionsForRole(session.role).canViewReps) {
    throw new Error("Not permitted");
  }
}

export async function addOfferAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  createOffer(name);
  revalidatePath("/dashboard/connections");
}

export async function saveCloseConnectionAction(formData: FormData) {
  await requireAdmin();
  const offerId = String(formData.get("offerId"));
  const apiKey = String(formData.get("apiKey") ?? "").trim();
  if (!offerId || !apiKey) return;
  upsertConnection(offerId, "close", { apiKey });
  revalidatePath("/dashboard/connections");
  revalidatePath("/dashboard");
}

export async function saveAirtableConnectionAction(formData: FormData) {
  await requireAdmin();
  const offerId = String(formData.get("offerId"));
  const token = String(formData.get("token") ?? "").trim();
  const baseId = String(formData.get("baseId") ?? "").trim();
  if (!offerId || !token || !baseId) return;
  upsertConnection(offerId, "airtable", {
    token,
    baseId,
    table: String(formData.get("table") ?? "").trim() || undefined,
    leadListTable: String(formData.get("leadListTable") ?? "").trim() || undefined,
    callOutcomeTable: String(formData.get("callOutcomeTable") ?? "").trim() || undefined,
  });
  revalidatePath("/dashboard/connections");
  revalidatePath("/dashboard");
}

export async function removeConnectionAction(formData: FormData) {
  await requireAdmin();
  const offerId = String(formData.get("offerId"));
  const sourceType = String(formData.get("sourceType")) as "close" | "airtable" | "gohighlevel";
  deleteConnection(offerId, sourceType);
  revalidatePath("/dashboard/connections");
  revalidatePath("/dashboard");
}
