import "server-only";
import type { DashboardSnapshot, MonthlyRevenuePoint, RepPerformance } from "../types";

// Live adapter for GoHighLevel (https://highlevel.stoplight.io/docs/integrations).
// Auth: Bearer token — use a Private Integration token (Settings -> Private
// Integrations in the sub-account) or an OAuth access token, plus the
// required "Version" header. Requires GHL_API_KEY and GHL_LOCATION_ID.
//
// Like the Close adapter, this pulls raw records via the standard list
// endpoints and aggregates in memory, since GHL doesn't expose a
// server-side aggregation API. Cursor pagination via startAfterId/
// startAfter, capped at MAX_PAGES for safety — raise it for larger accounts.

const BASE_URL = "https://services.leadconnectorhq.com";
const API_VERSION = "2021-07-28";
const PAGE_SIZE = 100;
const MAX_PAGES = 25;

interface GhlOpportunity {
  id: string;
  name: string;
  pipelineStageId: string;
  pipelineStageUniqueId?: string;
  status: "open" | "won" | "lost" | "abandoned";
  monetaryValue: number | null; // dollars, not cents, per GHL's API
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
}

interface GhlContact {
  id: string;
  dateAdded: string;
  tags?: string[];
}

function headers(apiKey: string) {
  return {
    Authorization: `Bearer ${apiKey}`,
    Version: API_VERSION,
    Accept: "application/json",
  };
}

async function fetchAllOpportunities(apiKey: string, locationId: string): Promise<GhlOpportunity[]> {
  const results: GhlOpportunity[] = [];
  let startAfterId: string | undefined;
  let startAfter: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(`${BASE_URL}/opportunities/search`);
    url.searchParams.set("location_id", locationId);
    url.searchParams.set("limit", String(PAGE_SIZE));
    if (startAfterId) url.searchParams.set("startAfterId", startAfterId);
    if (startAfter) url.searchParams.set("startAfter", startAfter);

    const res = await fetch(url.toString(), { headers: headers(apiKey), cache: "no-store" });
    if (!res.ok) throw new Error(`GHL API error ${res.status}: ${await res.text()}`);

    const json = (await res.json()) as {
      opportunities: GhlOpportunity[];
      meta?: { startAfterId?: string; startAfter?: string; total?: number };
    };
    results.push(...json.opportunities);

    if (!json.meta?.startAfterId || json.opportunities.length < PAGE_SIZE) break;
    startAfterId = json.meta.startAfterId;
    startAfter = json.meta.startAfter;
  }

  return results;
}

async function fetchAllContacts(apiKey: string, locationId: string): Promise<GhlContact[]> {
  const results: GhlContact[] = [];
  let startAfterId: string | undefined;
  let startAfter: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(`${BASE_URL}/contacts/`);
    url.searchParams.set("locationId", locationId);
    url.searchParams.set("limit", String(PAGE_SIZE));
    if (startAfterId) url.searchParams.set("startAfterId", startAfterId);
    if (startAfter) url.searchParams.set("startAfter", startAfter);

    const res = await fetch(url.toString(), { headers: headers(apiKey), cache: "no-store" });
    if (!res.ok) throw new Error(`GHL API error ${res.status}: ${await res.text()}`);

    const json = (await res.json()) as {
      contacts: GhlContact[];
      meta?: { startAfterId?: string; startAfter?: string };
    };
    results.push(...json.contacts);

    if (!json.meta?.startAfterId || json.contacts.length < PAGE_SIZE) break;
    startAfterId = json.meta.startAfterId;
    startAfter = json.meta.startAfter;
  }

  return results;
}

function monthKey(iso: string): string {
  const d = new Date(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

export async function getGoHighLevelSnapshot(credentials?: { apiKey: string; locationId: string }): Promise<DashboardSnapshot> {
  const apiKey = credentials?.apiKey ?? process.env.GHL_API_KEY;
  const locationId = credentials?.locationId ?? process.env.GHL_LOCATION_ID;
  if (!apiKey || !locationId) throw new Error("GHL_API_KEY / GHL_LOCATION_ID are not set");

  const [opportunities, contacts] = await Promise.all([
    fetchAllOpportunities(apiKey, locationId),
    fetchAllContacts(apiKey, locationId),
  ]);

  const wonOpps = opportunities.filter((o) => o.status === "won");
  const lostOpps = opportunities.filter((o) => o.status === "lost" || o.status === "abandoned");
  const activeOpps = opportunities.filter((o) => o.status === "open");

  // GHL reports monetaryValue in whole dollars; normalize to cents to match
  // the rest of the app's convention (Close reports cents natively).
  const toCents = (v: number | null) => Math.round((v ?? 0) * 100);
  const wonRevenueCents = wonOpps.reduce((sum, o) => sum + toCents(o.monetaryValue), 0);
  const lostRevenueCents = lostOpps.reduce((sum, o) => sum + toCents(o.monetaryValue), 0);
  const activePipelineCents = activeOpps.reduce((sum, o) => sum + toCents(o.monetaryValue), 0);

  const monthMap = new Map<string, MonthlyRevenuePoint>();
  for (const o of wonOpps) {
    const key = monthKey(o.updatedAt ?? o.createdAt);
    const bucket = monthMap.get(key) ?? { month: key, wonCents: 0, lostCents: 0, wonCount: 0, lostCount: 0 };
    bucket.wonCents += toCents(o.monetaryValue);
    bucket.wonCount += 1;
    monthMap.set(key, bucket);
  }
  for (const o of lostOpps) {
    const key = monthKey(o.updatedAt ?? o.createdAt);
    const bucket = monthMap.get(key) ?? { month: key, wonCents: 0, lostCents: 0, wonCount: 0, lostCount: 0 };
    bucket.lostCents += toCents(o.monetaryValue);
    bucket.lostCount += 1;
    monthMap.set(key, bucket);
  }
  const revenueByMonth = [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month));

  // GHL pipeline stage labels require a separate /pipelines call to resolve
  // pipelineStageId -> a human label; left as a follow-up (see README) so
  // this adapter doesn't silently show raw stage IDs. Status is a safe
  // three-bucket funnel in the meantime.
  const leadFunnel = [
    { id: "open", label: "Open", count: activeOpps.length, order: 1 },
    { id: "won", label: "Won", count: wonOpps.length, order: 2 },
    { id: "lost", label: "Lost / Abandoned", count: lostOpps.length, order: 3 },
  ];

  const repMap = new Map<string, RepPerformance>();
  for (const o of opportunities) {
    if (!o.assignedTo) continue;
    const rep = repMap.get(o.assignedTo) ?? {
      userId: o.assignedTo,
      name: o.assignedTo,
      wonCount: 0,
      wonCents: 0,
      lostCount: 0,
      activeCount: 0,
    };
    if (o.status === "won") {
      rep.wonCount += 1;
      rep.wonCents += toCents(o.monetaryValue);
    } else if (o.status === "lost" || o.status === "abandoned") {
      rep.lostCount += 1;
    } else {
      rep.activeCount += 1;
    }
    repMap.set(o.assignedTo, rep);
  }

  return {
    sourceLabel: "GoHighLevel (live)",
    isLive: true,
    asOf: new Date().toISOString(),
    totals: {
      leadCount: contacts.length,
      opportunityCount: opportunities.length,
      wonCount: wonOpps.length,
      lostCount: lostOpps.length,
      activeCount: activeOpps.length,
      wonRevenueCents,
      lostRevenueCents,
      activePipelineCents,
    },
    revenueByMonth,
    leadFunnel,
    reps: [...repMap.values()].sort((a, b) => b.wonCents - a.wonCents),
    // Tag-based campaign attribution varies too much per GHL sub-account to
    // generalize safely — surface it once a specific client's tagging
    // convention is known.
    campaigns: [],
  };
}
