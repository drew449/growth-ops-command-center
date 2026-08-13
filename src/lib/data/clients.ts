import "server-only";
import db from "../db/client";
import crypto from "node:crypto";
import { getConnection } from "./connections";

// "Client" and "offer" are used interchangeably in this codebase — the
// naming predates the multi-offer pivot. An offer no longer has one fixed
// `source`; it has zero or more connections (see connections.ts), since a
// single offer can pull from Close AND Airtable at once. Use
// offerHasConnection() to check what's actually wired up for a given offer.

export interface ClientConfig {
  id: string;
  name: string;
  isDemo: boolean;
}

interface OfferRow {
  id: string;
  name: string;
  is_demo: number;
}

function fromRow(row: OfferRow): ClientConfig {
  return { id: row.id, name: row.name, isDemo: !!row.is_demo };
}

export function listClients(): ClientConfig[] {
  const rows = db.prepare("SELECT * FROM offers ORDER BY is_demo ASC, created_at ASC").all() as OfferRow[];
  return rows.map(fromRow);
}

export function getClient(id: string): ClientConfig | undefined {
  const row = db.prepare("SELECT * FROM offers WHERE id = ?").get(id) as OfferRow | undefined;
  return row ? fromRow(row) : undefined;
}

export function defaultClientId(): string {
  const first = listClients()[0];
  if (!first) throw new Error("No offers exist — run npm run db:seed");
  return first.id;
}

export function createOffer(name: string): ClientConfig {
  const id = `offer_${crypto.randomUUID().slice(0, 8)}`;
  db.prepare("INSERT INTO offers (id, name, is_demo) VALUES (?, ?, 0)").run(id, name);
  return { id, name, isDemo: false };
}

export function offerHasConnection(offerId: string, sourceType: "close" | "airtable" | "gohighlevel"): boolean {
  return !!getConnection(offerId, sourceType);
}
