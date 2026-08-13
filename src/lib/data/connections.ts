import "server-only";
import db from "../db/client";
import crypto from "node:crypto";

export type SourceType = "close" | "airtable" | "gohighlevel" | "google_sheets";

// Credential shapes per source. Airtable's is a superset covering both the
// generic client-dashboard adapter (status/value field mapping) and the
// funnel-specific Lead List / Call Outcome tables — a given offer may only
// fill in the subset it actually uses.
export interface CloseCredentials {
  apiKey: string;
}
export interface AirtableCredentials {
  token: string;
  baseId: string;
  table?: string;
  statusField?: string;
  valueField?: string;
  wonStatuses?: string;
  lostStatuses?: string;
  leadListTable?: string;
  callOutcomeTable?: string;
  showedField?: string;
  dateOfCallField?: string;
  closedField?: string;
}
export interface GoHighLevelCredentials {
  apiKey: string;
  locationId: string;
}
export interface GoogleSheetsCredentials {
  sheetId: string;
  apiKey: string;
}

export type Credentials =
  | ({ type: "close" } & CloseCredentials)
  | ({ type: "airtable" } & AirtableCredentials)
  | ({ type: "gohighlevel" } & GoHighLevelCredentials)
  | ({ type: "google_sheets" } & GoogleSheetsCredentials);

interface ConnectionRow {
  id: string;
  offer_id: string;
  source_type: SourceType;
  credentials_json: string;
  updated_at: string;
}

export interface Connection {
  id: string;
  offerId: string;
  sourceType: SourceType;
  updatedAt: string;
}

// NOTE: credentials are stored as plain JSON in SQLite today, the same
// trust boundary as the rest of this local dev database. Before this holds
// real client API keys in a shared/deployed environment, encrypt this
// column (e.g. with a KMS-backed key) rather than storing secrets in the
// clear — see README "Your next steps".

export function getConnection<T extends Credentials>(offerId: string, sourceType: SourceType): T | undefined {
  const row = db
    .prepare("SELECT * FROM connections WHERE offer_id = ? AND source_type = ?")
    .get(offerId, sourceType) as ConnectionRow | undefined;
  if (!row) return undefined;
  return JSON.parse(row.credentials_json) as T;
}

export function listConnectionsForOffer(offerId: string): Connection[] {
  const rows = db.prepare("SELECT * FROM connections WHERE offer_id = ?").all(offerId) as ConnectionRow[];
  return rows.map((r) => ({ id: r.id, offerId: r.offer_id, sourceType: r.source_type, updatedAt: r.updated_at }));
}

export function upsertConnection(offerId: string, sourceType: SourceType, credentials: Record<string, unknown>): void {
  const existing = db
    .prepare("SELECT id FROM connections WHERE offer_id = ? AND source_type = ?")
    .get(offerId, sourceType) as { id: string } | undefined;

  if (existing) {
    db.prepare("UPDATE connections SET credentials_json = ?, updated_at = datetime('now') WHERE id = ?").run(
      JSON.stringify(credentials),
      existing.id
    );
  } else {
    db.prepare(
      "INSERT INTO connections (id, offer_id, source_type, credentials_json) VALUES (?, ?, ?, ?)"
    ).run(`conn_${crypto.randomUUID().slice(0, 8)}`, offerId, sourceType, JSON.stringify(credentials));
  }
}

export function deleteConnection(offerId: string, sourceType: SourceType): void {
  db.prepare("DELETE FROM connections WHERE offer_id = ? AND source_type = ?").run(offerId, sourceType);
}
