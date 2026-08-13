import "server-only";
import type { DashboardSnapshot } from "../types";

// Live adapter for Airtable (https://airtable.com/developers/web/api/introduction).
// Auth: Bearer personal access token (or OAuth token) with data.records:read
// scope on the target base. Requires AIRTABLE_TOKEN and AIRTABLE_BASE_ID.
//
// Unlike Close/GHL, Airtable has no fixed schema — every agency client's
// base names its lead/deal table and status/value fields differently. This
// adapter reads that mapping from env vars (with sensible defaults) rather
// than hard-coding field names, so it's a real starting point rather than
// something that only works against one specific base. Expect to tune the
// *_FIELD env vars per client base — see .env.example.

const API_BASE = "https://api.airtable.com/v0";
const PAGE_SIZE = 100;
const MAX_PAGES = 25;

interface AirtableRecord {
  id: string;
  createdTime: string;
  fields: Record<string, unknown>;
}

async function fetchAllRecords(token: string, baseId: string, table: string): Promise<AirtableRecord[]> {
  const results: AirtableRecord[] = [];
  let offset: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(`${API_BASE}/${baseId}/${encodeURIComponent(table)}`);
    url.searchParams.set("pageSize", String(PAGE_SIZE));
    if (offset) url.searchParams.set("offset", offset);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Airtable API error ${res.status}: ${await res.text()}`);

    const json = (await res.json()) as { records: AirtableRecord[]; offset?: string };
    results.push(...json.records);

    if (!json.offset) break;
    offset = json.offset;
  }

  return results;
}

function monthKey(iso: string): string {
  const d = new Date(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

export interface AirtableClientCredentials {
  token: string;
  baseId: string;
  table?: string;
  statusField?: string;
  valueField?: string;
  wonStatuses?: string;
  lostStatuses?: string;
}

export async function getAirtableSnapshot(credentials?: AirtableClientCredentials): Promise<DashboardSnapshot> {
  const token = credentials?.token ?? process.env.AIRTABLE_TOKEN;
  const baseId = credentials?.baseId ?? process.env.AIRTABLE_BASE_ID;
  if (!token || !baseId) throw new Error("AIRTABLE_TOKEN / AIRTABLE_BASE_ID are not set");

  const table = credentials?.table ?? process.env.AIRTABLE_TABLE ?? "Leads";
  const statusField = credentials?.statusField ?? process.env.AIRTABLE_STATUS_FIELD ?? "Status";
  const valueField = credentials?.valueField ?? process.env.AIRTABLE_VALUE_FIELD ?? "Deal Value";
  const wonValues = (credentials?.wonStatuses ?? process.env.AIRTABLE_WON_STATUSES ?? "Won,Closed Won").split(",").map((s) => s.trim());
  const lostValues = (credentials?.lostStatuses ?? process.env.AIRTABLE_LOST_STATUSES ?? "Lost,Closed Lost").split(",").map((s) => s.trim());

  const records = await fetchAllRecords(token, baseId, table);

  const funnelMap = new Map<string, number>();
  let wonCount = 0;
  let lostCount = 0;
  let activeCount = 0;
  let wonRevenueCents = 0;
  let lostRevenueCents = 0;
  let activePipelineCents = 0;
  const monthMap = new Map<string, { month: string; wonCents: number; lostCents: number; wonCount: number; lostCount: number }>();

  for (const record of records) {
    const status = String(record.fields[statusField] ?? "Unknown");
    funnelMap.set(status, (funnelMap.get(status) ?? 0) + 1);

    const rawValue = record.fields[valueField];
    const valueCents = typeof rawValue === "number" ? Math.round(rawValue * 100) : 0;
    const key = monthKey(record.createdTime);
    const bucket = monthMap.get(key) ?? { month: key, wonCents: 0, lostCents: 0, wonCount: 0, lostCount: 0 };

    if (wonValues.includes(status)) {
      wonCount += 1;
      wonRevenueCents += valueCents;
      bucket.wonCents += valueCents;
      bucket.wonCount += 1;
    } else if (lostValues.includes(status)) {
      lostCount += 1;
      lostRevenueCents += valueCents;
      bucket.lostCents += valueCents;
      bucket.lostCount += 1;
    } else {
      activeCount += 1;
      activePipelineCents += valueCents;
    }
    monthMap.set(key, bucket);
  }

  const leadFunnel = [...funnelMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count], i) => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label, count, order: i + 1 }));

  return {
    sourceLabel: `Airtable (live) — base ${baseId}, table "${table}"`,
    isLive: true,
    asOf: new Date().toISOString(),
    totals: {
      leadCount: records.length,
      opportunityCount: records.length,
      wonCount,
      lostCount,
      activeCount,
      wonRevenueCents,
      lostRevenueCents,
      activePipelineCents,
    },
    revenueByMonth: [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month)),
    leadFunnel,
    // Airtable has no built-in concept of a sales rep/owner field name we
    // can assume across bases — map AIRTABLE_OWNER_FIELD once a specific
    // client base is connected.
    reps: [],
    campaigns: [],
  };
}
